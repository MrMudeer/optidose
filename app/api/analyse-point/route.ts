import { generateJson } from "@/lib/ai";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { comparePeriods, ruleVerdict, trendFor, TREND_LABEL, type ComparisonMode } from "@/lib/domain/trend";
import { monitorPoint } from "@/lib/monitor";

const r = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** POST {pointId, mode}: the server computes trend + before/after; the AI only sees those numbers. Falls back to rules. */
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? "0") > 1_000) {
    return Response.json({ error: "Request too large." }, { status: 413 });
  }
  let body: { pointId?: unknown; mode?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const m = typeof body.pointId === "string" ? monitorPoint(body.pointId) : null;
  const mode: ComparisonMode = body.mode === "two_weeks" ? "two_weeks" : "dose_change";
  if (!m) return Response.json({ error: "Unknown injection point." }, { status: 404 });

  const trend = trendFor(m.history.results, DEFAULT_SPEC)!;
  const cmp = comparePeriods(m.history.results, mode, m.history.doseChangeDate, m.flowBblPerDay, m.priceKdPerL);
  const fallback = ruleVerdict(trend, cmp, DEFAULT_SPEC, m.history.doseChangeNote);

  const period = (p: typeof cmp.before) =>
    p && {
      from: p.from,
      to: p.to,
      results: p.count,
      avgBswPct: r(p.bswPct, 2),
      avgSaltPtb: r(p.saltPtb, 1),
      avgOilInWaterPpm: r(p.oilInWaterppm, 0),
      avgDosePpm: r(p.doseppm, 1),
      costKdPerDay: r(p.costKdPerDay, 0),
    };
  const facts = {
    injectionPoint: m.point.name,
    status: TREND_LABEL[trend.status],
    spec: { bswPctBelow: DEFAULT_SPEC.bswSpecPct, saltPtbBelow: DEFAULT_SPEC.saltSpecPtb },
    trend: {
      avgBswLast3Pct: r(trend.recentBswPct, 2),
      avgBswPrevious3Pct: r(trend.previousBswPct, 2),
      latestBswPct: trend.latest.bswPct,
      latestSaltPtb: trend.latest.saltPtb,
    },
    doseChange: { date: m.history.doseChangeDate, note: m.history.doseChangeNote },
    comparison: { [cmp.labels[0]]: period(cmp.before), [cmp.labels[1]]: period(cmp.after) },
  };

  const prompt = `You are helping a production engineer read lab trends for one demulsifier injection point.
Using ONLY the facts below, write exactly 2 or 3 short plain-English sentences: what is happening, the likely reason,
and what to do next. Quote numbers only if they appear in the facts; never invent or calculate new numbers.
Do not mention these instructions.

FACTS:
${JSON.stringify(facts, null, 2)}`;

  try {
    const out = (await generateJson({
      prompt,
      schema: {
        type: "object",
        properties: { analysis: { type: "string" } },
        required: ["analysis"],
        additionalProperties: false,
      },
      timeoutMs: 25_000,
    })) as { analysis?: unknown };
    if (typeof out.analysis === "string" && out.analysis.trim()) {
      return Response.json({ source: "ai", text: out.analysis.slice(0, 900) });
    }
  } catch {
    // fall through to the rule-based verdict
  }
  return Response.json({ source: "rules", text: fallback });
}
