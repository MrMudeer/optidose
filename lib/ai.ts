// Server-side only. The single place the app talks to an AI provider.
// Swap provider/model with env vars; keys never reach client code.
if (typeof window !== "undefined") {
  throw new Error("lib/ai.ts must only be imported on the server");
}

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export type AiImageInput = { mimeType: string; base64Data: string };

export type AiJsonRequest = {
  /** Instructions for the model. */
  prompt: string;
  /** Optional images (e.g. a lab-sheet photo). */
  images?: AiImageInput[];
  /** JSON schema (OpenAPI subset) the response must follow. */
  responseSchema?: Record<string, unknown>;
  timeoutMs?: number;
};

export function aiProvider(): string {
  return process.env.AI_PROVIDER ?? "gemini";
}

export function aiModel(): string {
  return process.env.AI_MODEL ?? "gemini-2.5-flash";
}

export function isAiConfigured(): boolean {
  return aiProvider() === "gemini" && Boolean(process.env.GEMINI_API_KEY);
}

export class AiError extends Error {
  constructor(message: string, readonly code: "not_configured" | "timeout" | "provider_error" | "bad_response") {
    super(message);
  }
}

/** Ask the model for a JSON answer. Returns the parsed JSON (caller must validate it). */
export async function generateJson(req: AiJsonRequest): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (aiProvider() !== "gemini" || !apiKey) {
    throw new AiError("AI is not configured on the server.", "not_configured");
  }

  const parts: Record<string, unknown>[] = [{ text: req.prompt }];
  for (const img of req.images ?? []) {
    parts.push({ inline_data: { mime_type: img.mimeType, data: img.base64Data } });
  }

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      ...(req.responseSchema ? { responseSchema: req.responseSchema } : {}),
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), req.timeoutMs ?? 45_000);
  let res: Response;
  try {
    res = await fetch(`${GEMINI_BASE}/${aiModel()}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw new AiError("The AI took too long to answer.", "timeout");
    throw new AiError("Could not reach the AI provider.", "provider_error");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    throw new AiError(`AI provider returned HTTP ${res.status}.`, "provider_error");
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("The AI answer was not valid JSON.", "bad_response");
  }
}
