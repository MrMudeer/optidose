import { rateForDoseLPerDay } from "./dose";

/**
 * OPTIDOSE screening model for a NEW crude sample.
 * Uncalibrated and illustrative: it turns crude properties and operating conditions into a suggested
 * bottle-test starting dose and test range. It does not predict that the crude will meet spec.
 */

export type ScreeningInput = {
  /** Inlet water content of the sample (% vol). Not the outlet BS&W spec. */
  inletWaterPct: number;
  viscosityCp: number;
  /** Recorded with the sample; not used by the model (viscosity is entered directly). */
  sampleTempC: number;
  /** Produced-water salinity, mg/L total dissolved solids. Not the outlet salt (PTB) spec. */
  waterSalinityMgL: number;
  apiGravity: number;
  /** Wet-crude production rate, bbl/day. */
  productionBblPerDay: number;
  separatorTempC: number;
  separationTimeMin: number;
  /** Current dose in ppm; 0 = no demulsifier yet. */
  currentDoseppm: number;
  /** Optional chemical price (KD/L); null = not given. */
  priceKdPerL: number | null;
};

export type FactorKey = "water" | "viscosity" | "separatorTemp" | "salinity" | "api" | "separationTime";

export type Factor = {
  key: FactorKey;
  label: string;
  inputText: string;
  referenceText: string;
  /** Multiplier on the base dose (1 = no effect). */
  multiplier: number;
  /** Plain-language effect, built from the computed multiplier. */
  effect: string;
};

export type ScreeningResult = {
  baseDoseppm: number;
  suggestedDoseppm: number;
  testRange: { fromppm: number; toppm: number };
  factors: Factor[];
  /** Model curve: dose vs water separation %, for the chart only (illustrative). */
  curve: { doseppm: number; separationPct: number }[];
  currentSeparationPct: number | null;
  suggestedSeparationPct: number;
  currentRateLPerDay: number;
  suggestedRateLPerDay: number;
  /** null when the current dose is 0 (percent change undefined). */
  changePct: number | null;
  currentCostKdPerDay: number | null;
  suggestedCostKdPerDay: number | null;
};

export const BASE_DOSE_PPM = 25;
export const MIN_DOSE_PPM = 5;
export const MAX_DOSE_PPM = 150;
export const MODEL_PEAK_SEPARATION_PCT = 95;

const REF = {
  water: 20,
  viscosity: 20,
  separatorTemp: 60,
  salinity: 100_000,
  api: 30,
  separationTime: 30,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type ScreeningErrors = Partial<Record<keyof ScreeningInput, string>>;

export function validateScreening(i: ScreeningInput): ScreeningErrors {
  const e: ScreeningErrors = {};
  const ok = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;
  if (!ok(i.inletWaterPct, 0, 95)) e.inletWaterPct = "Water content must be from 0 to 95 %.";
  if (!ok(i.viscosityCp, 0.5, 10_000)) e.viscosityCp = "Viscosity must be from 0.5 to 10,000 cP.";
  if (!ok(i.sampleTempC, -10, 200)) e.sampleTempC = "Sample temperature must be from −10 to 200 °C.";
  if (!ok(i.waterSalinityMgL, 0, 350_000)) e.waterSalinityMgL = "Salinity must be from 0 to 350,000 mg/L.";
  if (!ok(i.apiGravity, 5, 70)) e.apiGravity = "API gravity must be from 5 to 70 °API.";
  if (!ok(i.productionBblPerDay, 1, 2_000_000)) e.productionBblPerDay = "Production must be above 0 and up to 2,000,000 bbl/day.";
  if (!ok(i.separatorTempC, 5, 200)) e.separatorTempC = "Separator temperature must be from 5 to 200 °C.";
  if (!ok(i.separationTimeMin, 1, 1440)) e.separationTimeMin = "Separation time must be from 1 to 1,440 min.";
  if (!ok(i.currentDoseppm, 0, 1000)) e.currentDoseppm = "Current dose must be from 0 to 1,000 ppm.";
  if (i.priceKdPerL !== null && !ok(i.priceKdPerL, 0, 100)) e.priceKdPerL = "Price must be from 0 to 100 KD/L.";
  return e;
}

/** Illustrative model curve: bell-shaped on a log-dose axis, peaking at the suggested dose (under-treat left, over-treat right). */
export function modelSeparationPct(doseppm: number, suggestedDoseppm: number): number {
  if (doseppm <= 0) return 0;
  const z = Math.log(doseppm / suggestedDoseppm) / 0.45;
  return MODEL_PEAK_SEPARATION_PCT * Math.exp(-0.5 * z * z);
}

function effectText(m: number): string {
  const pct = Math.round((m - 1) * 100);
  if (pct === 0) return "no change to the base dose";
  return pct > 0 ? `raises the dose by about ${pct} %` : `lowers the dose by about ${-pct} %`;
}

const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });

export type ConditionInput = Pick<
  ScreeningInput,
  "inletWaterPct" | "viscosityCp" | "waterSalinityMgL" | "apiGravity" | "separatorTempC" | "separationTimeMin"
>;

/** How each crude property / operating condition scales the dose vs typical reference conditions. */
export function conditionFactors(i: ConditionInput): Factor[] {
  const raw: Omit<Factor, "effect">[] = [
    {
      key: "water",
      label: "Inlet water content",
      inputText: `${fmt(i.inletWaterPct, 1)} % vol`,
      referenceText: `${REF.water} %`,
      multiplier: clamp(1 + 0.01 * (i.inletWaterPct - REF.water), 0.7, 1.6),
    },
    {
      key: "viscosity",
      label: "Crude viscosity",
      inputText: `${fmt(i.viscosityCp, 1)} cP`,
      referenceText: `${REF.viscosity} cP`,
      multiplier: clamp((i.viscosityCp / REF.viscosity) ** 0.15, 0.8, 1.6),
    },
    {
      key: "separatorTemp",
      label: "Separator temperature",
      inputText: `${fmt(i.separatorTempC, 0)} °C`,
      referenceText: `${REF.separatorTemp} °C`,
      multiplier: clamp(1 - 0.008 * (i.separatorTempC - REF.separatorTemp), 0.7, 1.4),
    },
    {
      key: "salinity",
      label: "Water salinity",
      inputText: `${fmt(i.waterSalinityMgL, 0)} mg/L`,
      referenceText: `${fmt(REF.salinity, 0)} mg/L`,
      multiplier: clamp(1 - 0.0005 * ((i.waterSalinityMgL - REF.salinity) / 1000), 0.85, 1.15),
    },
    {
      key: "api",
      label: "Oil density (API gravity)",
      inputText: `${fmt(i.apiGravity, 1)} °API`,
      referenceText: `${REF.api} °API`,
      multiplier: clamp(1 + 0.02 * (REF.api - i.apiGravity), 0.7, 1.6),
    },
    {
      key: "separationTime",
      label: "Separation time",
      inputText: `${fmt(i.separationTimeMin, 0)} min`,
      referenceText: `${REF.separationTime} min`,
      multiplier: clamp((REF.separationTime / i.separationTimeMin) ** 0.3, 0.75, 1.5),
    },
  ];
  return raw.map((f) => ({ ...f, effect: effectText(f.multiplier) }));
}

/** Product of all condition multipliers. */
export function conditionMultiplier(i: ConditionInput): number {
  return conditionFactors(i).reduce((p, f) => p * f.multiplier, 1);
}

export function screenDose(i: ScreeningInput): ScreeningResult {
  const factors = conditionFactors(i);
  const product = factors.reduce((p, f) => p * f.multiplier, 1);
  const suggestedDoseppm = Math.round(clamp(BASE_DOSE_PPM * product, MIN_DOSE_PPM, MAX_DOSE_PPM) * 2) / 2;
  const testRange = {
    fromppm: Math.round(suggestedDoseppm * 0.7 * 2) / 2,
    toppm: Math.round(suggestedDoseppm * 1.3 * 2) / 2,
  };

  const maxDose = Math.max(suggestedDoseppm * 2.2, i.currentDoseppm * 1.15, 10);
  const curve: ScreeningResult["curve"] = [];
  const n = 60;
  for (let k = 1; k <= n; k++) {
    const d = (maxDose * k) / n;
    curve.push({ doseppm: d, separationPct: modelSeparationPct(d, suggestedDoseppm) });
  }

  const currentRateLPerDay = rateForDoseLPerDay(i.currentDoseppm, i.productionBblPerDay);
  const suggestedRateLPerDay = rateForDoseLPerDay(suggestedDoseppm, i.productionBblPerDay);
  const price = i.priceKdPerL;

  return {
    baseDoseppm: BASE_DOSE_PPM,
    suggestedDoseppm,
    testRange,
    factors,
    curve,
    currentSeparationPct: i.currentDoseppm > 0 ? modelSeparationPct(i.currentDoseppm, suggestedDoseppm) : null,
    suggestedSeparationPct: modelSeparationPct(suggestedDoseppm, suggestedDoseppm),
    currentRateLPerDay,
    suggestedRateLPerDay,
    changePct: i.currentDoseppm > 0 ? (suggestedDoseppm / i.currentDoseppm - 1) * 100 : null,
    currentCostKdPerDay: price !== null ? currentRateLPerDay * price : null,
    suggestedCostKdPerDay: price !== null ? suggestedRateLPerDay * price : null,
  };
}
