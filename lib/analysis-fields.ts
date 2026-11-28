// Dose Advisor form fields: types, sample values, prefill from a point, and conversion to/from the URL and the
// recommendation input. No domain maths here; the logic lives in lib/domain/recommend.ts.
import type { RecommendInput } from "@/lib/domain/recommend";
import { validateScreening } from "@/lib/domain/screening";
import { parseNumber } from "@/lib/parse";
import { currentFor, findPoint, historyFor, type Point } from "@/lib/points";
import { fmtNum } from "@/lib/format";

export const FIELD_KEYS = [
  "company",
  "oilfield",
  "pointId",
  "sampleId",
  "sampleDate",
  "inletWaterPct",
  "viscosityCp",
  "sampleTempC",
  "waterSalinityMgL",
  "apiGravity",
  "productionBblPerDay",
  "separatorTempC",
  "separationTimeMin",
  "currentDoseppm",
  "priceKdPerL",
  "outletBswPct",
  "outletSaltPtb",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];
export type AnalysisFields = Record<FieldKey, string>;

export const EMPTY_FIELDS: AnalysisFields = Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as AnalysisFields;

const MAX_LEN = 80;

export function sampleIdFor(point: Point, date: string): string {
  // e.g. S-1128-GC4MA: date (MMDD) + point initials.
  const initials = point.id
    .split("-")
    .map((part, i) => (i === 0 ? part : part[0]))
    .join("")
    .toUpperCase();
  return `S-${date.slice(5).replace("-", "")}-${initials}`;
}

/** Prefill every reading from the point's typical crude and latest operating record. */
export function fieldsForPoint(point: Point, date: string): AnalysisFields {
  const c = currentFor(point);
  const t = point.typical;
  return {
    company: point.company,
    oilfield: point.oilfield,
    pointId: point.id,
    sampleId: sampleIdFor(point, date),
    sampleDate: date,
    inletWaterPct: String(t.inletWaterPct),
    viscosityCp: String(t.viscosityCp),
    sampleTempC: String(t.sampleTempC),
    waterSalinityMgL: fmtNum(t.waterSalinityMgL, 0),
    apiGravity: String(t.apiGravity),
    productionBblPerDay: fmtNum(c.flowBblPerDay, 0),
    separatorTempC: String(t.separatorTempC),
    separationTimeMin: String(t.separationTimeMin),
    currentDoseppm: fmtNum(c.doseppm, 1),
    priceKdPerL: String(c.priceKdPerL),
    outletBswPct: String(point.latest.bswPct),
    outletSaltPtb: String(point.latest.saltPtb),
  };
}

/** Illustrative sample: GC-4 Manifold A today, with a wetter crude than usual (30 % vs 25 % water). */
export function sampleFields(point: Point, date: string): AnalysisFields {
  return { ...fieldsForPoint(point, date), inletWaterPct: "30" };
}

export function fieldsToQuery(f: AnalysisFields): string {
  const q = new URLSearchParams();
  for (const k of FIELD_KEYS) if (f[k].trim()) q.set(k, f[k].trim().slice(0, MAX_LEN));
  return q.toString();
}

export function fieldsFromQuery(q: URLSearchParams): AnalysisFields {
  const f = { ...EMPTY_FIELDS };
  for (const k of FIELD_KEYS) f[k] = (q.get(k) ?? "").slice(0, MAX_LEN);
  return f;
}

/** Saved history entries may come from older versions: keep only known string fields. */
export function sanitizeFields(raw: unknown): AnalysisFields {
  const f = { ...EMPTY_FIELDS };
  if (raw && typeof raw === "object") {
    for (const k of FIELD_KEYS) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === "string") f[k] = v.slice(0, MAX_LEN);
    }
  }
  return f;
}

export type FieldErrors = Partial<Record<FieldKey, string>>;

/** Validate and convert the form into the recommendation input. */
export function toRecommendInput(f: AnalysisFields): { input: RecommendInput | null; point: Point | null; errors: FieldErrors } {
  const point = findPoint(f.pointId);
  const n = (k: FieldKey) => parseNumber(f[k]);
  const conditions = {
    inletWaterPct: n("inletWaterPct"),
    viscosityCp: n("viscosityCp"),
    sampleTempC: n("sampleTempC"),
    waterSalinityMgL: n("waterSalinityMgL"),
    apiGravity: n("apiGravity"),
    productionBblPerDay: n("productionBblPerDay"),
    separatorTempC: n("separatorTempC"),
    separationTimeMin: n("separationTimeMin"),
    currentDoseppm: n("currentDoseppm"),
    priceKdPerL: n("priceKdPerL"),
  };
  const errors: FieldErrors = { ...validateScreening(conditions) };
  if (!point) errors.pointId = "Choose the injection point.";
  if (!Number.isFinite(conditions.priceKdPerL)) errors.priceKdPerL = "Enter the chemical price (KD/L).";
  const bsw = n("outletBswPct");
  const salt = n("outletSaltPtb");
  if (!(Number.isFinite(bsw) && bsw >= 0 && bsw <= 100)) errors.outletBswPct = "Enter today's outlet BS&W (0 to 100 %).";
  if (!(Number.isFinite(salt) && salt >= 0 && salt <= 1000)) errors.outletSaltPtb = "Enter today's outlet salt (0 to 1,000 PTB).";
  if (Object.keys(errors).length > 0 || !point) return { input: null, point, errors };
  const h = historyFor(point.id);
  return {
    point,
    errors,
    input: {
      pointId: point.id,
      history: h.rows,
      bottleTest: h.bottleTest,
      typical: point.typical,
      today: { ...conditions, outletBswPct: bsw, outletSaltPtb: salt },
    },
  };
}
