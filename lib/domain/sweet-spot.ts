import { annualCostKd, rateForDoseLPerDay } from "./dose";
import { meetsAim } from "./quality";
import { bswAimPct, saltAimPtb, type SpecSettings } from "./settings";

/** One lab result at one dose. */
export type HistoryRow = { doseppm: number; bswPct: number; saltPtb: number };

/** All results at the same dose, combined. */
export type DoseGroup = {
  doseppm: number;
  count: number;
  meanBswPct: number;
  meanSaltPtb: number;
  /** Worst (highest) results at this dose: a dose passes only if every repeat passes. */
  maxBswPct: number;
  maxSaltPtb: number;
  passes: boolean;
};

export type Confidence = "High" | "Medium" | "Low";

export type SweetSpotContext = {
  currentDoseppm: number;
  flowBblPerDay: number;
  priceKdPerL: number;
  /** Optional bottle-test optimum, only counted when it is for the same injection point. */
  bottleTest?: { injectionPointId: string; optimumDoseppm: number } | null;
  injectionPointId: string;
};

export type SweetSpotResult =
  | {
      ok: true;
      groups: DoseGroup[];
      recommendedDoseppm: number;
      /** The neighbour dose(s) above the recommendation that also pass. */
      supportingDoses: number[];
      /** Continuous run of passing doses that contains the recommendation. */
      passingRun: { fromppm: number; toppm: number };
      /** True only when BS&W itself fails at a tested dose above the passing run (over-treat seen on the plotted metric). */
      uShaped: boolean;
      confidence: Confidence;
      confidenceReason: string;
      bottleTestAgrees: boolean | null;
      /** Worst measured results at the recommended dose. */
      qualityAtRecommended: { bswPct: number; saltPtb: number };
      currentRateLPerDay: number;
      recommendedRateLPerDay: number;
      /** Potential (not achieved) saving per year; 0 when the current dose is already at or below the recommendation. */
      potentialSavingKdPerYear: number;
      aimBswPct: number;
      aimSaltPtb: number;
    }
  | {
      ok: false;
      groups: DoseGroup[];
      reason: string;
      aimBswPct: number;
      aimSaltPtb: number;
    };

export const MIN_DISTINCT_DOSES = 5;
/** A supporting neighbour must be within this many ppm above the recommended dose. */
export const MAX_NEIGHBOUR_GAP_PPM = 5;
/** A passing run stops at a gap wider than this between tested doses (untested gaps are not shaded as passing). */
export const MAX_RUN_GAP_PPM = 10;
/** Bottle-test optimum must be within this many ppm to count as agreeing. */
export const BOTTLE_AGREEMENT_PPM = 3;

export type RowError = { index: number; message: string };

export function validateHistoryRows(rows: HistoryRow[]): RowError[] {
  const errors: RowError[] = [];
  rows.forEach((r, index) => {
    if (!Number.isFinite(r.doseppm) || r.doseppm <= 0 || r.doseppm > 1000) {
      errors.push({ index, message: "Dose must be above 0 and up to 1,000 ppm." });
    } else if (!Number.isFinite(r.bswPct) || r.bswPct < 0 || r.bswPct > 100) {
      errors.push({ index, message: "BS&W must be between 0 and 100 %." });
    } else if (!Number.isFinite(r.saltPtb) || r.saltPtb < 0 || r.saltPtb > 1000) {
      errors.push({ index, message: "Salt must be from 0 to 1,000 PTB." });
    }
  });
  return errors;
}

/** Sort rows by dose and combine repeats at the same dose. */
export function groupByDose(rows: HistoryRow[], spec: SpecSettings): DoseGroup[] {
  const byDose = new Map<number, HistoryRow[]>();
  for (const r of rows) {
    const key = Math.round(r.doseppm * 1000) / 1000;
    byDose.set(key, [...(byDose.get(key) ?? []), r]);
  }
  return [...byDose.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([doseppm, rs]) => {
      const maxBswPct = Math.max(...rs.map((r) => r.bswPct));
      const maxSaltPtb = Math.max(...rs.map((r) => r.saltPtb));
      return {
        doseppm,
        count: rs.length,
        meanBswPct: rs.reduce((s, r) => s + r.bswPct, 0) / rs.length,
        meanSaltPtb: rs.reduce((s, r) => s + r.saltPtb, 0) / rs.length,
        maxBswPct,
        maxSaltPtb,
        passes: meetsAim(maxBswPct, maxSaltPtb, spec),
      };
    });
}

/**
 * Recommended dose = lowest tested dose that passes (every repeat ≤ aim for BS&W and salt),
 * whose next tested dose (≤ MAX_NEIGHBOUR_GAP_PPM higher) also passes, with a failing dose below it.
 * Only measured doses are recommended: no extrapolation outside the tested range.
 */
export function findSweetSpot(rows: HistoryRow[], spec: SpecSettings, ctx: SweetSpotContext): SweetSpotResult {
  const aimBswPct = bswAimPct(spec);
  const aimSaltPtb = saltAimPtb(spec);
  const groups = groupByDose(rows, spec);
  const fail = (reason: string): SweetSpotResult => ({ ok: false, groups, reason, aimBswPct, aimSaltPtb });

  if (validateHistoryRows(rows).length > 0) return fail("Some rows are invalid. Fix them to see a recommendation.");
  if (groups.length < MIN_DISTINCT_DOSES) {
    return fail(`Insufficient evidence: need results at ${MIN_DISTINCT_DOSES} or more different doses (have ${groups.length}).`);
  }

  let idx = -1;
  for (let i = 1; i < groups.length - 1; i++) {
    const g = groups[i];
    const next = groups[i + 1];
    const hasFailBelow = groups.slice(0, i).some((x) => !x.passes);
    if (g.passes && next.passes && next.doseppm - g.doseppm <= MAX_NEIGHBOUR_GAP_PPM && hasFailBelow) {
      idx = i;
      break;
    }
  }
  if (idx === -1) {
    const anyPass = groups.some((g) => g.passes);
    const lowestPasses = groups[0].passes;
    if (!anyPass) return fail("Insufficient evidence: no tested dose keeps BS&W and salt within the safety margin.");
    if (lowestPasses) {
      return fail(
        "Insufficient evidence: even the lowest tested dose passes, so the real minimum may be lower. Test lower doses first.",
      );
    }
    return fail(
      `Insufficient evidence: no passing dose has a passing neighbour within ${MAX_NEIGHBOUR_GAP_PPM} ppm above it. Add repeat or nearby tests.`,
    );
  }

  const rec = groups[idx];
  let runEnd = idx;
  while (
    runEnd + 1 < groups.length &&
    groups[runEnd + 1].passes &&
    groups[runEnd + 1].doseppm - groups[runEnd].doseppm <= MAX_RUN_GAP_PPM
  ) {
    runEnd++;
  }
  const supportingDoses = groups
    .slice(idx + 1, runEnd + 1)
    .filter((g) => g.doseppm - rec.doseppm <= MAX_NEIGHBOUR_GAP_PPM * 2)
    .map((g) => g.doseppm);
  const uShaped = groups.slice(runEnd + 1).some((g) => g.maxBswPct > aimBswPct);

  const bt = ctx.bottleTest;
  const bottleTestAgrees =
    bt && bt.injectionPointId === ctx.injectionPointId
      ? Math.abs(bt.optimumDoseppm - rec.doseppm) <= BOTTLE_AGREEMENT_PPM
      : null;

  let confidence: Confidence;
  let confidenceReason: string;
  if (supportingDoses.length >= 2 && bottleTestAgrees) {
    confidence = "High";
    confidenceReason = `${supportingDoses.length} higher doses also pass and the bottle test agrees.`;
  } else if (supportingDoses.length >= 1) {
    confidence = "Medium";
    confidenceReason =
      bottleTestAgrees === false
        ? "Neighbouring doses pass, but the bottle test optimum differs."
        : `${supportingDoses.length} higher dose(s) also pass${bottleTestAgrees === null ? "; no bottle test for this point" : ""}.`;
  } else {
    confidence = "Low";
    confidenceReason = "Little supporting evidence around the recommended dose.";
  }

  const currentRateLPerDay = rateForDoseLPerDay(ctx.currentDoseppm, ctx.flowBblPerDay);
  const recommendedRateLPerDay = rateForDoseLPerDay(rec.doseppm, ctx.flowBblPerDay);
  const potentialSavingKdPerYear = Math.max(0, annualCostKd(currentRateLPerDay - recommendedRateLPerDay, ctx.priceKdPerL));

  return {
    ok: true,
    groups,
    recommendedDoseppm: rec.doseppm,
    supportingDoses,
    passingRun: { fromppm: rec.doseppm, toppm: groups[runEnd].doseppm },
    uShaped,
    confidence,
    confidenceReason,
    bottleTestAgrees,
    qualityAtRecommended: { bswPct: rec.maxBswPct, saltPtb: rec.maxSaltPtb },
    currentRateLPerDay,
    recommendedRateLPerDay,
    potentialSavingKdPerYear,
    aimBswPct,
    aimSaltPtb,
  };
}
