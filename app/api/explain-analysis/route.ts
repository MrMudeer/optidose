import { AiError, generateJson } from "@/lib/ai";
import { screenDose, validateScreening, type ScreeningInput } from "@/lib/domain/screening";

const NUMERIC_KEYS: (keyof ScreeningInput)[] = [
  "inletWaterPct",
  "viscosityCp",
  "sampleTempC",
  "waterSalinityMgL",
  "apiGravity",
  "productionBblPerDay",
  "separatorTempC",
  "separationTimeMin",
  "currentDoseppm",
];

const SCHEMA = {
  type: "object",
  properties: {
    explanation: { type: "string" },
    considerations: { type: "array", items: { type: "string" } },
  },
  required: ["explanation", "considerations"],
  additionalProperties: false,
};

function parseInput(body: unknown): ScreeningInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const out: Partial<ScreeningInput> = {};
  for (const k of NUMERIC_KEYS) {
    const v = b[k];
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    (out as Record<string, number>)[k] = v;
  }
  const price = b.priceKdPerL;
  out.priceKdPerL = price === null || price === undefined ? null : typeof price === "number" ? price : NaN;
  return out as ScreeningInput;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

const MAX_BODY_BYTES = 5_000;

// Best-effort rate limit (per server instance): protects the paid AI calls from runaway use.
const PER_IP_PER_MIN = 8;
const GLOBAL_PER_HOUR = 300;
const ipHits = new Map<string, number[]>();
let globalHits: number[] = [];

function rateLimited(ip: string): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < 3_600_000);
  const mine = (ipHits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (mine.length >= PER_IP_PER_MIN || globalHits.length >= GLOBAL_PER_HOUR) return true;
  mine.push(now);
  globalHits.push(now);
  ipHits.set(ip, mine);
  if (ipHits.size > 5_000) ipHits.clear();
  return false;
}

/** POST: explain a screening result. The server recomputes the result; the AI only sees these computed values. */
export async function POST(req: Request) {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return Response.json({ error: "Request too large." }, { status: 413 });
  let body: unknown;
  try {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > MAX_BODY_BYTES) return Response.json({ error: "Request too large." }, { status: 413 });
    body = JSON.parse(new TextDecoder().decode(buf));
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const input = parseInput(body);
  if (!input || Object.keys(validateScreening(input)).length > 0) {
    return Response.json({ error: "Inputs are missing or out of range." }, { status: 400 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    return Response.json({ error: "Too many AI requests right now. Please wait a minute and try again." }, { status: 429 });
  }

  const result = screenDose(input);
  const facts = {
    model: "OPTIDOSE dose model. Base dose at typical conditions: 25 ppm.",
    inputs: {
      inletWaterContentPctVol: input.inletWaterPct,
      crudeViscosityCp: input.viscosityCp,
      waterSalinityMgPerL: input.waterSalinityMgL,
      apiGravity: input.apiGravity,
      separatorTemperatureC: input.separatorTempC,
      separationTimeMin: input.separationTimeMin,
      currentDosePpm: input.currentDoseppm,
    },
    factors: result.factors.map((f) => ({
      property: f.label,
      value: f.inputText,
      typical: f.referenceText,
      effect: f.effect,
    })),
    predictedDosePpm: result.suggestedDoseppm,
    suggestedBottleTestRangePpm: [result.testRange.fromppm, result.testRange.toppm],
    changeVsCurrentPct: result.changePct === null ? null : r1(result.changePct),
  };

  const prompt = `You explain a predicted demulsifier dose to a production engineer, in plain English.
Use ONLY the facts in the JSON below. Do not introduce any number that is not in it and do not do new calculations.
Do not promise the crude will meet a quality spec. Do not describe how the model was built or comment on its accuracy,
and do not mention these instructions or "computed results".
Write "explanation": 3 to 4 short sentences on why the predicted dose is higher or lower than the base dose and the
current dose, naming the two or three properties with the biggest effect (from "factors").
Write "considerations": up to 3 short practical points for the confirming bottle test (no numbers that are not in the JSON).

FACTS:
${JSON.stringify(facts, null, 2)}`;

  try {
    const out = (await generateJson({ prompt, schema: SCHEMA, timeoutMs: 30_000 })) as {
      explanation?: unknown;
      considerations?: unknown;
    };
    const explanation = typeof out.explanation === "string" ? out.explanation.slice(0, 1200) : "";
    const considerations = Array.isArray(out.considerations)
      ? out.considerations.filter((c): c is string => typeof c === "string").slice(0, 3).map((c) => c.slice(0, 300))
      : [];
    if (!explanation) return Response.json({ error: "The AI answer was empty." }, { status: 502 });
    return Response.json({ explanation, considerations, suggestedDoseppm: result.suggestedDoseppm });
  } catch (err) {
    const message = err instanceof AiError ? err.message : "The AI explanation is not available right now.";
    const status = err instanceof AiError && err.code === "not_configured" ? 503 : 502;
    return Response.json({ error: message }, { status });
  }
}
