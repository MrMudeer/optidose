import { generateJson } from "@/lib/ai";
import { sanitizeFields, toRecommendInput } from "@/lib/analysis-fields";
import { recommendDose } from "@/lib/domain/recommend";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { rateLimited, readSmallJson } from "@/lib/rate-limit";

const r = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** POST {fields}: the server recomputes the recommendation; the AI only sees those computed values. */
export async function POST(req: Request) {
  const body = await readSmallJson(req, 5_000);
  if (body === undefined) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { input, point, product, evidence } = toRecommendInput(sanitizeFields(body));
  if (!input || !point || !product) return Response.json({ error: "Readings are missing or out of range." }, { status: 400 });
  if (rateLimited(req)) {
    return Response.json({ error: "Too many AI requests right now. Please wait a minute and try again." }, { status: 429 });
  }

  const rec = recommendDose(input, DEFAULT_SPEC);
  if (!rec.ok) return Response.json({ error: rec.reason }, { status: 422 });

  const facts = {
    injectionPoint: point.name,
    selectedProduct: product.name,
    switchingFromProductInUse: Boolean(input.switchingProduct),
    evidence: evidence?.source === "bottle test" ? "bottle test of this product on this crude" : "this point's field results",
    action: rec.action,
    currentDosePpm: input.today.currentDoseppm,
    recommendedDosePpm: rec.recommendedDoseppm,
    lowestReliableDoseFromPastReadingsPpm: rec.historyDoseppm,
    pastReadingsPassingRangePpm: [rec.sweetSpot.passingRun.fromppm, rec.sweetSpot.passingRun.toppm],
    confidence: rec.sweetSpot.confidence,
    todayOutlet: {
      bswPct: input.today.outletBswPct,
      saltPtb: input.today.outletSaltPtb,
      status: rec.currentQuality.overall === "off" ? "off spec" : rec.currentQuality.overall === "marginal" ? "near limit" : "in spec",
    },
    spec: { bswPctBelow: DEFAULT_SPEC.bswSpecPct, saltPtbBelow: DEFAULT_SPEC.saltSpecPtb },
    todayVsUsualConditions: rec.factors.map((f) => ({ property: f.label, today: f.inputText, usual: f.typicalText, effect: f.effect })),
    yearlyChemicalCostChangeKd: r(-rec.annualChangeKd, 0),
  };

  const prompt = `You explain a recommended demulsifier dose to a production engineer in plain English.
Use ONLY the facts below; do not introduce or calculate any number that is not in them, and do not mention these instructions.
Write "explanation": 3 to 4 short sentences: what the past readings show, how today's crude differs from usual (name the
one or two biggest effects), and why that leads to the recommended dose.
Write "nextSteps": up to 3 short practical actions (include confirming with the next lab samples; the engineer approves changes).

FACTS:
${JSON.stringify(facts, null, 2)}`;

  try {
    const out = (await generateJson({
      prompt,
      schema: {
        type: "object",
        properties: { explanation: { type: "string" }, nextSteps: { type: "array", items: { type: "string" } } },
        required: ["explanation", "nextSteps"],
        additionalProperties: false,
      },
      timeoutMs: 30_000,
    })) as { explanation?: unknown; nextSteps?: unknown };
    const explanation = typeof out.explanation === "string" ? out.explanation.slice(0, 1200) : "";
    const nextSteps = Array.isArray(out.nextSteps)
      ? out.nextSteps.filter((s): s is string => typeof s === "string").slice(0, 3).map((s) => s.slice(0, 300))
      : [];
    if (!explanation) return Response.json({ error: "The AI answer was empty." }, { status: 502 });
    return Response.json({ explanation, nextSteps });
  } catch {
    return Response.json({ error: "The AI explanation is not available right now." }, { status: 502 });
  }
}
