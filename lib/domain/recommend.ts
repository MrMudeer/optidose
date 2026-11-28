import { annualCostKd, rateForDoseLPerDay } from "./dose";
import { assessQuality, type QualityResult } from "./quality";
import { conditionFactors, conditionMultiplier, type ConditionInput, type Factor } from "./screening";
import type { SpecSettings } from "./settings";
import { planStepDown, type StepDownPlan } from "./step-down";
import { findSweetSpot, type HistoryRow, type SweetSpotResult } from "./sweet-spot";

/**
 * Recommended dose for one injection point, from its past readings plus today's readings.
 *
 * 1. Past readings (dose vs outlet BS&W and salt) give the lowest dose that has reliably kept the oil in spec
 *    with the safety margin (findSweetSpot).
 * 2. Today's crude and operating conditions vs the point's typical conditions scale that dose
 *    (e.g. wetter or heavier crude → more). The scaled dose is kept inside the tested passing range: it never goes
 *    below the evidence and never above the highest dose that has been seen to pass.
 * 3. Today's outlet results decide whether it is safe to cut: if they are off spec, the dose is not cut.
 */

export type RecommendInput = {
  pointId: string;
  history: HistoryRow[];
  bottleTest: { injectionPointId: string; optimumDoseppm: number } | null;
  typical: ConditionInput;
  today: ConditionInput & {
    productionBblPerDay: number;
    currentDoseppm: number;
    /** Price of the selected product (KD/L). */
    priceKdPerL: number;
    /** Price of the product in use today (KD/L); equals priceKdPerL when not switching. */
    currentPriceKdPerL: number;
    outletBswPct: number;
    outletSaltPtb: number;
  };
  /** True when the selected product is not the one in use today (the current dose is for the old product). */
  switchingProduct?: boolean;
};

export type DoseAction = "reduce" | "increase" | "hold" | "switch";

export type Recommendation =
  | {
      ok: true;
      recommendedDoseppm: number;
      /** Lowest reliable dose from past readings, before today's adjustment. */
      historyDoseppm: number;
      /** Today's conditions vs typical (1 = same). */
      conditionMultiplier: number;
      /** Factors comparing today with the point's typical conditions. */
      factors: (Factor & { typicalText: string })[];
      /** True when the adjusted dose was limited to the tested passing range. */
      clampedToEvidence: boolean;
      action: DoseAction;
      currentQuality: QualityResult;
      /** Worst measured results at the history dose (quality expected at the recommendation). */
      expectedQuality: QualityResult;
      currentRateLPerDay: number;
      recommendedRateLPerDay: number;
      /** Potential yearly saving (positive) or extra cost (negative) vs today. */
      annualChangeKd: number;
      sweetSpot: Extract<SweetSpotResult, { ok: true }>;
      stepDown: StepDownPlan | null;
      message: string;
    }
  | { ok: false; reason: string; sweetSpot: SweetSpotResult; currentQuality: QualityResult };

const half = (n: number) => Math.round(n * 2) / 2;
const f = (n: number, d = 1) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export function recommendDose(input: RecommendInput, spec: SpecSettings): Recommendation {
  const t = input.today;
  const currentQuality = assessQuality(t.outletBswPct, t.outletSaltPtb, spec);
  const sweetSpot = findSweetSpot(input.history, spec, {
    injectionPointId: input.pointId,
    currentDoseppm: t.currentDoseppm > 0 ? t.currentDoseppm : 1,
    flowBblPerDay: t.productionBblPerDay,
    priceKdPerL: t.priceKdPerL,
    bottleTest: input.bottleTest,
  });
  if (!sweetSpot.ok) {
    return { ok: false, reason: sweetSpot.reason, sweetSpot, currentQuality };
  }

  const multiplier = conditionMultiplier(t) / conditionMultiplier(input.typical);
  const raw = sweetSpot.recommendedDoseppm * multiplier;
  const lo = sweetSpot.passingRun.fromppm;
  const hi = sweetSpot.passingRun.toppm;
  let recommended = half(Math.min(hi, Math.max(lo, raw)));
  const clampedToEvidence = Math.abs(recommended - half(raw)) > 1e-9;

  let action: DoseAction;
  let message: string;
  if (input.switchingProduct) {
    action = "switch";
    message = currentQuality.inSpec
      ? `With this product, its test results show ${f(lo)} ppm and above keeps the oil in spec. Adjusted for today's crude, ${f(recommended)} ppm is the starting dose for a field trial.`
      : `Today's results are off spec. With this product, ${f(recommended)} ppm is the starting dose to trial; confirm quality recovers before relying on it.`;
  } else if (!currentQuality.inSpec) {
    if (t.currentDoseppm >= recommended) {
      // Off spec while already at or above the dose that has worked: cutting is unsafe, more may over-treat.
      recommended = half(t.currentDoseppm);
      action = "hold";
      message = `Today's results are off spec even at ${f(t.currentDoseppm)} ppm, at or above the dose that has worked before. Do not cut, and do not simply add more: check for over-treatment or a process change with a bottle test.`;
    } else {
      action = "increase";
      message = `Today's results are off spec and ${f(t.currentDoseppm)} ppm is below the ${f(recommended)} ppm that past readings show this crude needs. Raise the dose.`;
    }
  } else if (Math.abs(recommended - t.currentDoseppm) < 0.5) {
    action = "hold";
    message = "The current dose is already at the recommended level. Keep it and keep sampling.";
  } else if (recommended < t.currentDoseppm) {
    action = "reduce";
    message = `Past readings show ${f(lo)} ppm and above keeps the oil in spec here. Adjusted for today's crude, ${f(recommended)} ppm should be enough, below today's ${f(t.currentDoseppm)} ppm.`;
  } else {
    action = "increase";
    message = `${f(t.currentDoseppm)} ppm is below the ${f(recommended)} ppm that past readings show this crude needs. Raise it before quality slips.`;
  }

  const currentRateLPerDay = rateForDoseLPerDay(t.currentDoseppm, t.productionBblPerDay);
  const recommendedRateLPerDay = rateForDoseLPerDay(recommended, t.productionBblPerDay);
  const typicalFactors = conditionFactors(input.typical);
  const factors = conditionFactors(t).map((fct, i) => ({
    ...fct,
    multiplier: fct.multiplier / typicalFactors[i].multiplier,
    effect: relEffect(fct.multiplier / typicalFactors[i].multiplier),
    typicalText: typicalFactors[i].inputText,
  }));

  return {
    ok: true,
    recommendedDoseppm: recommended,
    historyDoseppm: sweetSpot.recommendedDoseppm,
    conditionMultiplier: multiplier,
    factors,
    clampedToEvidence,
    action,
    currentQuality,
    expectedQuality: assessQuality(sweetSpot.qualityAtRecommended.bswPct, sweetSpot.qualityAtRecommended.saltPtb, spec),
    currentRateLPerDay,
    recommendedRateLPerDay,
    annualChangeKd:
      annualCostKd(currentRateLPerDay, t.currentPriceKdPerL) - annualCostKd(recommendedRateLPerDay, t.priceKdPerL),
    sweetSpot,
    stepDown:
      action === "reduce" && t.currentDoseppm > recommended
        ? planStepDown({
            currentDoseppm: t.currentDoseppm,
            targetDoseppm: recommended,
            floorDoseppm: recommended,
            stepFraction: 0.1,
            holdDays: 3,
            flowBblPerDay: t.productionBblPerDay,
            priceKdPerL: t.priceKdPerL,
          })
        : null,
    message,
  };
}

function relEffect(m: number): string {
  const pct = Math.round((m - 1) * 100);
  if (pct === 0) return "same as usual";
  return pct > 0 ? `needs about ${pct} % more` : `needs about ${-pct} % less`;
}
