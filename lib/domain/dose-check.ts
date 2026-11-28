import { annualCostKd, doseppm, rateForDoseLPerDay } from "./dose";
import { assessQuality, type QualityResult } from "./quality";
import type { SpecSettings } from "./settings";

/** Validated dose band for one injection point (from past trials / sweet-spot work). */
export type DoseBand = { minppm: number; maxppm: number };

export type DoseCheckInput = {
  rateLPerDay: number;
  flowBblPerDay: number;
  bswPct: number;
  saltPtb: number;
  priceKdPerL: number;
  /** Validated band for this point; null = no validated band yet. */
  band: DoseBand | null;
  /** Wet-crude flow the pump rate was last set for; null = unknown. */
  referenceFlowBblPerDay: number | null;
};

export type DoseStatus =
  | "on_target"
  | "overdosed"
  | "underdosed"
  | "over_treat_suspected"
  | "wrong_rate_for_flow"
  | "check_process"
  | "unclassified";

export const STATUS_LABEL: Record<DoseStatus, string> = {
  on_target: "On target",
  overdosed: "Overdosed",
  underdosed: "Underdosed",
  over_treat_suspected: "Over-treat suspected",
  wrong_rate_for_flow: "Wrong rate for current flow",
  check_process: "Check process",
  unclassified: "Unclassified",
};

export type DoseCheckResult = {
  doseppm: number;
  annualCostKd: number;
  quality: QualityResult;
  status: DoseStatus;
  reason: string;
  /** Pump rate (L/day) that would put the dose at the top of the validated band (null if no band). */
  rateAtBandMaxLPerDay: number | null;
  /** Pump rate (L/day) for the band middle (null if no band). */
  rateAtBandMidLPerDay: number | null;
  /**
   * Potential yearly saving (KD) from trimming the pump to the top of the validated band.
   * Only set when status is "overdosed" AND quality is fully ok (outside the safety margin).
   * Potential, not achieved: quality after the change is unverified until a step-down trial.
   */
  potentialSavingKdPerYear: number | null;
  /** Relative flow change vs reference flow (0.2 = +20 %), null if no reference. */
  flowChangeFraction: number | null;
};

export type FieldErrors = Partial<Record<keyof DoseCheckInput, string>>;

/** A flow change bigger than this, with the dose outside its band, means the pump was not re-set. */
export const FLOW_CHANGE_THRESHOLD = 0.15;

/** Plausible upper limits; anything above is almost certainly a typo (and avoids overflow). */
export const INPUT_LIMITS = {
  rateLPerDay: 100_000,
  flowBblPerDay: 2_000_000,
  saltPtb: 1_000,
  priceKdPerL: 100,
} as const;

export function validateDoseCheck(input: DoseCheckInput): FieldErrors {
  const e: FieldErrors = {};
  const inRange = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;
  if (!inRange(input.rateLPerDay, 0, INPUT_LIMITS.rateLPerDay))
    e.rateLPerDay = `Enter a pump rate from 0 to ${INPUT_LIMITS.rateLPerDay.toLocaleString("en-US")} L/day.`;
  if (!inRange(input.flowBblPerDay, Number.MIN_VALUE, INPUT_LIMITS.flowBblPerDay))
    e.flowBblPerDay = `Enter a crude flow above 0 and up to ${INPUT_LIMITS.flowBblPerDay.toLocaleString("en-US")} bbl/day.`;
  if (!inRange(input.bswPct, 0, 100)) e.bswPct = "BS&W must be between 0 and 100 %.";
  if (!inRange(input.saltPtb, 0, INPUT_LIMITS.saltPtb)) e.saltPtb = `Salt must be from 0 to ${INPUT_LIMITS.saltPtb} PTB.`;
  if (!inRange(input.priceKdPerL, 0, INPUT_LIMITS.priceKdPerL))
    e.priceKdPerL = `Price must be from 0 to ${INPUT_LIMITS.priceKdPerL} KD/L.`;
  if (input.band && !(input.band.minppm > 0 && input.band.maxppm >= input.band.minppm)) {
    e.band = "Dose band is invalid.";
  }
  return e;
}

const fmt = (n: number, d = 1) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });

export function checkDose(input: DoseCheckInput, spec: SpecSettings): DoseCheckResult {
  const dose = doseppm(input.rateLPerDay, input.flowBblPerDay);
  const cost = annualCostKd(input.rateLPerDay, input.priceKdPerL);
  const quality = assessQuality(input.bswPct, input.saltPtb, spec);
  const { band } = input;

  const flowChangeFraction =
    input.referenceFlowBblPerDay && input.referenceFlowBblPerDay > 0
      ? input.flowBblPerDay / input.referenceFlowBblPerDay - 1
      : null;

  const base = {
    doseppm: dose,
    annualCostKd: cost,
    quality,
    flowChangeFraction,
    rateAtBandMaxLPerDay: band ? rateForDoseLPerDay(band.maxppm, input.flowBblPerDay) : null,
    rateAtBandMidLPerDay: band ? rateForDoseLPerDay((band.minppm + band.maxppm) / 2, input.flowBblPerDay) : null,
    potentialSavingKdPerYear: null as number | null,
  };

  if (!band) {
    return {
      ...base,
      status: "unclassified",
      reason: `No validated dose band for this point yet, so ${fmt(dose)} ppm cannot be judged. Run a sweet-spot study first.`,
    };
  }

  const below = dose < band.minppm;
  const above = dose > band.maxppm;
  const bandText = `${fmt(band.minppm, 0)}–${fmt(band.maxppm, 0)} ppm`;
  const qualityText = quality.inSpec ? "quality is in spec" : "quality is OFF spec";

  // 1. Flow moved a lot, the pump was NOT re-set (the same rate was in band at the reference flow),
  //    so the dose drifted out of band only because the flow changed.
  const doseAtReferenceFlow =
    input.referenceFlowBblPerDay && input.referenceFlowBblPerDay > 0
      ? doseppm(input.rateLPerDay, input.referenceFlowBblPerDay)
      : null;
  const wasInBandAtReference =
    doseAtReferenceFlow !== null && doseAtReferenceFlow >= band.minppm && doseAtReferenceFlow <= band.maxppm;
  if (
    (below || above) &&
    wasInBandAtReference &&
    flowChangeFraction !== null &&
    Math.abs(flowChangeFraction) > FLOW_CHANGE_THRESHOLD
  ) {
    const dir = flowChangeFraction > 0 ? "up" : "down";
    return {
      ...base,
      status: "wrong_rate_for_flow",
      reason: `Crude flow is ${dir} ${fmt(Math.abs(flowChangeFraction) * 100, 0)} % from the flow the pump was set for, so the same pump rate now gives ${fmt(dose)} ppm (band ${bandText}); ${qualityText}. Suggest re-setting the pump to about ${fmt(base.rateAtBandMidLPerDay!, 0)} L/day, for the engineer to approve.`,
    };
  }

  if (above && quality.inSpec) {
    // Only estimate a saving when quality has the full safety margin; near the limit, do not cut.
    if (quality.overall !== "ok") {
      return {
        ...base,
        status: "overdosed",
        reason: `Dose ${fmt(dose)} ppm is above the validated band (${bandText}), but quality is near the spec limit. Do not cut the dose yet: investigate why quality is marginal first.`,
      };
    }
    const saving = annualCostKd(input.rateLPerDay - base.rateAtBandMaxLPerDay!, input.priceKdPerL);
    return {
      ...base,
      status: "overdosed",
      potentialSavingKdPerYear: Math.max(0, saving),
      reason: `Dose ${fmt(dose)} ppm is above the validated band (${bandText}) while ${qualityText} with margin: chemical is probably being wasted. A step-down trial toward ${fmt(band.maxppm, 0)} ppm is worth testing, with engineer approval.`,
    };
  }

  if (above && !quality.inSpec) {
    return {
      ...base,
      status: "over_treat_suspected",
      reason: `Dose ${fmt(dose)} ppm is above the band (${bandText}) and ${qualityText}. Too much demulsifier can stabilise the emulsion: adding more is unlikely to help. Check with a bottle test before changing.`,
    };
  }

  if (below && !quality.inSpec) {
    return {
      ...base,
      status: "underdosed",
      reason: `Dose ${fmt(dose)} ppm is below the band (${bandText}) and ${qualityText}. Raise toward ${fmt((band.minppm + band.maxppm) / 2, 0)} ppm (about ${fmt(base.rateAtBandMidLPerDay!, 0)} L/day).`,
    };
  }

  if (below && quality.inSpec) {
    return {
      ...base,
      status: "underdosed",
      reason: `Dose ${fmt(dose)} ppm is below the band (${bandText}). ${quality.overall === "marginal" ? "Quality is inside the safety margin" : "Quality is in spec for now"}; watch the next lab results closely.`,
    };
  }

  // In band.
  if (!quality.inSpec) {
    return {
      ...base,
      status: "check_process",
      reason: `Dose ${fmt(dose)} ppm is inside the band (${bandText}) but ${qualityText}. The dose is probably not the cause: check temperature, wash water, interface level or a sampling error.`,
    };
  }

  return {
    ...base,
    status: "on_target",
    reason: `Dose ${fmt(dose)} ppm is inside the validated band (${bandText}) and ${qualityText}.`,
  };
}
