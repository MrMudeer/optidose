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

export function aiProvider(): string {
  return process.env.AI_PROVIDER ?? "anthropic";
}

export function aiModel(): string {
  return process.env.AI_MODEL ?? "claude-opus-5-5";
}

export function isAiConfigured(): boolean {
  return aiProvider() === "anthropic" && Boolean(process.env.ANTHROPIC_API_KEY);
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
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 1 });
  return client;
}

/** Ask the model for a JSON answer that follows `schema`. Returns parsed JSON; the caller still validates values. */
export async function generateJson(req: AiJsonRequest): Promise<unknown> {
  if (!isAiConfigured()) {
    throw new AiError("AI is not configured on the server.", "not_configured");
  }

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
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("The AI answer was not valid JSON.", "bad_response");
  }
}
