// Server-side only. The single place the app talks to an AI provider.
// Model is set by env var; the key never reaches client code.
import Anthropic from "@anthropic-ai/sdk";

if (typeof window !== "undefined") {
  throw new Error("lib/ai.ts must only be imported on the server");
}

export type AiImageInput = {
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  base64Data: string;
};

export type AiJsonRequest = {
  /** Instructions for the model. */
  prompt: string;
  /** Optional images (e.g. a lab-sheet photo). */
  images?: AiImageInput[];
  /** JSON schema the answer must follow (structured outputs). */
  schema: Record<string, unknown>;
  timeoutMs?: number;
};

export type AiProvider = "openrouter" | "anthropic";

export function aiProvider(): AiProvider {
  return process.env.AI_PROVIDER === "anthropic" ? "anthropic" : "openrouter";
}

export function aiModel(): string {
  if (process.env.AI_MODEL) return process.env.AI_MODEL;
  return aiProvider() === "anthropic" ? "claude-sonnet-5-5" : "anthropic/claude-sonnet-5.5";
}

export function isAiConfigured(): boolean {
  return aiProvider() === "anthropic"
    ? Boolean(process.env.ANTHROPIC_API_KEY)
    : Boolean(process.env.OPENROUTER_API_KEY);
}

export type AiErrorCode = "not_configured" | "timeout" | "provider_error" | "refused" | "bad_response";

export class AiError extends Error {
  constructor(
    message: string,
    readonly code: AiErrorCode,
  ) {
    super(message);
  }
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 0 });
  return client;
}

/** Ask the model for a JSON answer that follows `schema`. Returns parsed JSON; the caller still validates values. */
export async function generateJson(req: AiJsonRequest): Promise<unknown> {
  if (!isAiConfigured()) {
    throw new AiError("AI is not configured on the server.", "not_configured");
  }
  return aiProvider() === "anthropic" ? generateJsonAnthropic(req) : generateJsonOpenRouter(req);
}

function parseJsonText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("The AI answer was not valid JSON.", "bad_response");
  }
}

// OpenRouter: OpenAI-compatible chat completions endpoint, called with fetch.
async function generateJsonOpenRouter(req: AiJsonRequest): Promise<unknown> {
  const content: Record<string, unknown>[] = [{ type: "text", text: req.prompt }];
  for (const img of req.images ?? []) {
    content.push({ type: "image_url", image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` } });
  }

  // One deadline for the whole call, including reading the response body.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), req.timeoutMs ?? 60_000);
  let data: {
    choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[];
  };
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "OPTIDOSE",
      },
      body: JSON.stringify({
        model: aiModel(),
        max_tokens: 8000,
        messages: [{ role: "user", content }],
        response_format: {
          type: "json_schema",
          json_schema: { name: "result", strict: true, schema: req.schema },
        },
        provider: { require_parameters: true },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error("AI provider error", res.status, (await res.text()).slice(0, 300));
      throw new AiError(`AI provider error (HTTP ${res.status}).`, "provider_error");
    }
    data = (await res.json()) as typeof data;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if ((err as Error).name === "AbortError") {
      throw new AiError("The AI took too long to answer. Please try again.", "timeout");
    }
    throw new AiError("Could not reach the AI provider.", "provider_error");
  } finally {
    clearTimeout(timer);
  }
  const choice = data.choices?.[0];
  if (choice?.message?.refusal || choice?.finish_reason === "refusal") {
    throw new AiError("The AI declined to read this input.", "refused");
  }
  return parseJsonText(choice?.message?.content ?? "");
}

// Direct Anthropic API (set AI_PROVIDER=anthropic).
async function generateJsonAnthropic(req: AiJsonRequest): Promise<unknown> {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const img of req.images ?? []) {
    content.push({ type: "image", source: { type: "base64", media_type: img.mimeType, data: img.base64Data } });
  }
  content.push({ type: "text", text: req.prompt });

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await getClient().beta.messages.create(
      {
        model: aiModel(),
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
          effort: "low",
          format: { type: "json_schema", schema: req.schema },
        },
        messages: [{ role: "user", content }],
      },
      { timeout: req.timeoutMs ?? 60_000 },
    );
  } catch (err) {
    if (err instanceof Anthropic.APIConnectionTimeoutError) {
      throw new AiError("The AI took too long to answer. Please try again.", "timeout");
    }
    if (err instanceof Anthropic.APIError) {
      console.error("AI provider error", err.status, err.message);
      throw new AiError(`AI provider error (HTTP ${err.status ?? "?"}).`, "provider_error");
    }
    throw new AiError("Could not reach the AI provider.", "provider_error");
  }

  if (response.stop_reason === "refusal") {
    throw new AiError("The AI declined to read this input.", "refused");
  }

  const text = response.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("");
  return parseJsonText(text);
}
