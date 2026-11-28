import { annualCostKd, costPer1000BblKd, doseppm, rateForDoseLPerDay } from "./dose";
import { assessQuality, type QualityResult } from "./quality";
import type { Recommendation } from "./recommend";
import type { SpecSettings } from "./settings";
import { findSweetSpot, type Confidence, type HistoryRow } from "./sweet-spot";
import { DAYS_PER_YEAR } from "./units";

/**
 * Cost Intelligence maths: annual chemical cost, cost per 1,000 bbl, validated (completed) savings,
 * potential (recommended) savings, and the vendor comparison. Pure functions only.
 * Quality guard: a saving only counts when BS&W and salt stay in spec.
 */

/** Annual chemical cost (KD) = pump rate (L/day) × 365 × price (KD/L). */
export function annualChemicalCostKd(rateLPerDay: number, priceKdPerL: number): number {
  return annualCostKd(rateLPerDay, priceKdPerL);
}

/** Barrels of wet crude treated per year. */
export function annualBblTreated(flowBblPerDay: number): number {
  return flowBblPerDay * DAYS_PER_YEAR;
}

/** Yearly cost difference (KD) between two costs per 1,000 bbl at a given flow. Positive = first is dearer. */
export function annualDiffFromPer1000Kd(fromPer1000Kd: number, toPer1000Kd: number, flowBblPerDay: number): number {
  return ((fromPer1000Kd - toPer1000Kd) * annualBblTreated(flowBblPerDay)) / 1000;
}

// ---------- Validated savings (completed step-downs only) ----------

export type Trial = {
  pointId: string;
  status: "completed" | "in-progress" | "planned" | "abandoned";
  fromDoseppm: number;
  toDoseppm: number;
  flowBblPerDay: number;
  priceKdPerL: number;
  /** Worst outlet results held at the new dose (needed for a completed trial). */
  bswPctAfter?: number;
  saltPtbAfter?: number;
};

export type TrialSaving = { trial: Trial; counted: boolean; reason: string; savingKdPerYear: number };

/** Run-rate saving of one trial: annualised dose cut. Counts only when completed and quality stayed in spec. */
export function trialSaving(trial: Trial, spec: SpecSettings): TrialSaving {
  const saving = annualCostKd(
    rateForDoseLPerDay(trial.fromDoseppm, trial.flowBblPerDay) - rateForDoseLPerDay(trial.toDoseppm, trial.flowBblPerDay),
    trial.priceKdPerL,
  );
  if (trial.status !== "completed") return { trial, counted: false, reason: "Not completed", savingKdPerYear: 0 };
  if (trial.bswPctAfter === undefined || trial.saltPtbAfter === undefined) {
    return { trial, counted: false, reason: "No lab results after the cut", savingKdPerYear: 0 };
  }
  if (!assessQuality(trial.bswPctAfter, trial.saltPtbAfter, spec).inSpec) {
    return { trial, counted: false, reason: "Quality went off spec", savingKdPerYear: 0 };
  }
  if (!(saving > 0)) return { trial, counted: false, reason: "No dose cut", savingKdPerYear: 0 };
  return { trial, counted: true, reason: "Completed, in spec", savingKdPerYear: saving };
}

export function validatedSavingsKdPerYear(trials: Trial[], spec: SpecSettings): number {
  return trials.reduce((s, t) => s + trialSaving(t, spec).savingKdPerYear, 0);
}

// ---------- Per-point cost and potential (dose) saving ----------

export type PointCostInput = {
  rateLPerDay: number;
  flowBblPerDay: number;
  priceKdPerL: number;
  currentBswPct: number;
  currentSaltPtb: number;
  /** Dose Advisor recommendation for the point (null when there is no history). */
  recommendation: Recommendation | null;
};

export type PointCost = {
  doseppm: number;
  annualCostKd: number;
  costPer1000BblKd: number;
  quality: QualityResult;
  /** Potential saving per year from the Dose Advisor recommendation (0 when none that keeps spec). */
  potentialSavingKdPerYear: number;
  recommendedDoseppm: number | null;
  confidence: Confidence | null;
};

export function pointCost(input: PointCostInput, spec: SpecSettings): PointCost {
  const doseppmValue = doseppm(input.rateLPerDay, input.flowBblPerDay);
  const quality = assessQuality(input.currentBswPct, input.currentSaltPtb, spec);
  const rec = input.recommendation;
  let potential = 0;
  if (rec && rec.ok && rec.action === "reduce" && quality.inSpec && rec.expectedQuality.inSpec) {
    potential = Math.max(0, rec.annualChangeKd);
  }
  return {
    doseppm: doseppmValue,
    annualCostKd: annualChemicalCostKd(input.rateLPerDay, input.priceKdPerL),
    costPer1000BblKd: costPer1000BblKd(doseppmValue, input.priceKdPerL),
    quality,
    potentialSavingKdPerYear: potential,
    recommendedDoseppm: rec && rec.ok ? rec.recommendedDoseppm : null,
    confidence: rec && rec.ok && potential > 0 ? rec.sweetSpot.confidence : null,
  };
}

/** Flow-weighted average cost per 1,000 bbl = total annual cost ÷ total barrels treated × 1,000. */
export function averageCostPer1000BblKd(rows: { annualCostKd: number; flowBblPerDay: number }[]): number {
  const bbl = rows.reduce((s, r) => s + annualBblTreated(r.flowBblPerDay), 0);
  if (!(bbl > 0)) return 0;
  return (rows.reduce((s, r) => s + r.annualCostKd, 0) / bbl) * 1000;
}

/** Overall confidence of a set of savings: the confidence that carries the largest share of the KD. */
export function savingsConfidence(items: { savingKdPerYear: number; confidence: Confidence | null }[]): Confidence | null {
  const by: Record<Confidence, number> = { High: 0, Medium: 0, Low: 0 };
  for (const i of items) if (i.confidence && i.savingKdPerYear > 0) by[i.confidence] += i.savingKdPerYear;
  const best = (Object.entries(by) as [Confidence, number][]).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : null;
}

/** Indexes of the top-N rows by potential saving (only rows with a saving). */
export function topOpportunities(savings: number[], n = 5): number[] {
  return savings
    .map((s, i) => ({ s, i }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => x.i);
}

// ---------- Savings split ----------

export type SavingsSplit = { doseKd: number; productKd: number; totalKd: number; doseShare: number };

export function savingsSplit(doseKd: number, productKd: number): SavingsSplit {
  const d = Math.max(0, doseKd);
  const p = Math.max(0, productKd);
  const total = d + p;
  return { doseKd: d, productKd: p, totalKd: total, doseShare: total > 0 ? d / total : 0 };
}

// ---------- Vendor comparison ----------

export type VendorInput = { id: string; name: string; priceKdPerL: number; bottleTest: HistoryRow[] };

export type VendorResult = {
  id: string;
  name: string;
  priceKdPerL: number;
  ok: boolean;
  reason?: string;
  sweetSpotppm: number | null;
  bswPctAtSweetSpot: number | null;
  saltPtbAtSweetSpot: number | null;
  costPer1000BblKd: number | null;
  annualCostKd: number | null;
  rank: number | null;
};

export type VendorComparison = {
  vendors: VendorResult[];
  cheapest: VendorResult | null;
  current: VendorResult | null;
  /** Yearly product saving: cheapest vs the current product, both at their own sweet spot. */
  annualSavingVsCurrentKd: number;
};

/**
 * Sweet spot per product = lowest tested dose that keeps BS&W (and salt) within the aim, with a passing
 * neighbour (findSweetSpot). Ranked by cost per 1,000 bbl at that dose, never by price per litre.
 */
export function compareVendors(
  vendors: VendorInput[],
  opts: { flowBblPerDay: number; currentProductId: string; injectionPointId: string },
  spec: SpecSettings,
): VendorComparison {
  const results: VendorResult[] = vendors.map((v) => {
    const ss = findSweetSpot(v.bottleTest, spec, {
      injectionPointId: opts.injectionPointId,
      currentDoseppm: 1,
      flowBblPerDay: opts.flowBblPerDay,
      priceKdPerL: v.priceKdPerL,
      bottleTest: null,
    });
    const base = { id: v.id, name: v.name, priceKdPerL: v.priceKdPerL, rank: null };
    if (!ss.ok) {
      return {
        ...base,
        ok: false,
        reason: ss.reason,
        sweetSpotppm: null,
        bswPctAtSweetSpot: null,
        saltPtbAtSweetSpot: null,
        costPer1000BblKd: null,
        annualCostKd: null,
      };
    }
    const dose = ss.recommendedDoseppm;
    return {
      ...base,
      ok: true,
      sweetSpotppm: dose,
      bswPctAtSweetSpot: ss.qualityAtRecommended.bswPct,
      saltPtbAtSweetSpot: ss.qualityAtRecommended.saltPtb,
      costPer1000BblKd: costPer1000BblKd(dose, v.priceKdPerL),
      annualCostKd: annualChemicalCostKd(rateForDoseLPerDay(dose, opts.flowBblPerDay), v.priceKdPerL),
    };
  });
  const ranked = results.filter((r) => r.ok).sort((a, b) => a.costPer1000BblKd! - b.costPer1000BblKd!);
  ranked.forEach((r, i) => (r.rank = i + 1));
  const cheapest = ranked[0] ?? null;
  const current = results.find((r) => r.id === opts.currentProductId) ?? null;
  const annualSavingVsCurrentKd =
    cheapest && current && current.ok
      ? Math.max(0, annualDiffFromPer1000Kd(current.costPer1000BblKd!, cheapest.costPer1000BblKd!, opts.flowBblPerDay))
      : 0;
  return { vendors: results, cheapest, current, annualSavingVsCurrentKd };
}
