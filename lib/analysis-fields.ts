// Dose Advisor form fields: types, sample values, and conversion to/from the URL and the model input.
// No domain maths here; the model lives in lib/domain/screening.ts.
import type { ScreeningInput } from "@/lib/domain/screening";
import { parseNumber } from "@/lib/parse";
import { POINTS, type Point } from "@/lib/points";

export type AnalysisFields = {
  company: string;
  oilfield: string;
  well: string;
  sampleId: string;
  sampleDate: string;
  inletWaterPct: string;
  viscosityCp: string;
  sampleTempC: string;
  waterSalinityMgL: string;
  apiGravity: string;
  productionBblPerDay: string;
  separatorTempC: string;
  separationTimeMin: string;
  currentDoseppm: string;
  priceKdPerL: string;
};

export const FIELD_KEYS = [
  "company",
  "oilfield",
  "well",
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
] as const satisfies readonly (keyof AnalysisFields)[];

export const EMPTY_FIELDS: AnalysisFields = Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as AnalysisFields;

/** Illustrative sample: GC-4 Manifold A, so the result links straight into Sweet Spot for that point. */
export const SAMPLE_FIELDS: AnalysisFields = {
  company: "Sample Oil Co.",
  oilfield: "North Field",
  well: "GC-4 Manifold A",
  sampleId: "S-2026-1127-01",
  sampleDate: "2026-11-27",
  inletWaterPct: "25",
  viscosityCp: "30",
  sampleTempC: "40",
  waterSalinityMgL: "150,000",
  apiGravity: "28",
  productionBblPerDay: "40,000",
  separatorTempC: "60",
  separationTimeMin: "30",
  currentDoseppm: "45",
  priceKdPerL: "2.2",
};

const MAX_LEN = 80;

export function fieldsToQuery(f: AnalysisFields): string {
  const q = new URLSearchParams();
  for (const k of FIELD_KEYS) if (f[k].trim()) q.set(k, f[k].trim().slice(0, MAX_LEN));
  return q.toString();
}

/** Read fields from a URL; unknown keys are ignored, values are length-limited. */
export function fieldsFromQuery(q: URLSearchParams): AnalysisFields {
  const f = { ...EMPTY_FIELDS };
  for (const k of FIELD_KEYS) f[k] = (q.get(k) ?? "").slice(0, MAX_LEN);
  return f;
}

export function hasAnyField(f: AnalysisFields): boolean {
  return FIELD_KEYS.some((k) => f[k].trim() !== "");
}

export function toScreeningInput(f: AnalysisFields): ScreeningInput {
  return {
    inletWaterPct: parseNumber(f.inletWaterPct),
    viscosityCp: parseNumber(f.viscosityCp),
    sampleTempC: parseNumber(f.sampleTempC),
    waterSalinityMgL: parseNumber(f.waterSalinityMgL),
    apiGravity: parseNumber(f.apiGravity),
    productionBblPerDay: parseNumber(f.productionBblPerDay),
    separatorTempC: parseNumber(f.separatorTempC),
    separationTimeMin: parseNumber(f.separationTimeMin),
    // Blank current dose is an error, not zero: the engineer must type 0 explicitly.
    currentDoseppm: parseNumber(f.currentDoseppm),
    priceKdPerL: f.priceKdPerL.trim() === "" ? null : parseNumber(f.priceKdPerL),
  };
}

/** The known injection point that a typed well / point ID refers to (by id or name, case-insensitive), if any. */
export function matchPoint(well: string): Point | null {
  const w = well.trim().toLowerCase();
  if (!w) return null;
  return POINTS.find((p) => p.id.toLowerCase() === w || p.name.toLowerCase() === w) ?? null;
}
