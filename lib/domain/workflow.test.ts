import { describe, expect, it } from "vitest";
import sample from "@/data/sample-sweetspot.json";
import { rateForDoseLPerDay } from "./dose";
import { assessQuality } from "./quality";
import { screenDose, validateScreening, type ScreeningInput } from "./screening";
import { bswAimPct, DEFAULT_SPEC, saltAimPtb, validateSpec } from "./settings";
import { planStepDown, validateStepDown, type StepDownInput } from "./step-down";
import { findSweetSpot, groupByDose, type HistoryRow, type SweetSpotContext } from "./sweet-spot";

const CTX: SweetSpotContext = {
  injectionPointId: "gc4-manifold-a",
  currentDoseppm: 45,
  flowBblPerDay: 40_000,
  priceKdPerL: 2.2,
  bottleTest: { injectionPointId: sample.bottleTest.injectionPointId, optimumDoseppm: sample.bottleTest.optimumDoseppm },
};
const ROWS: HistoryRow[] = sample.history.map((h) => ({ doseppm: h.doseppm, bswPct: h.bswPct, saltPtb: h.saltPtb }));

describe("settings and margin", () => {
  it("aims: BS&W 0.30 %, salt 8 PTB, inclusive", () => {
    expect(bswAimPct(DEFAULT_SPEC)).toBeCloseTo(0.3, 10);
    expect(saltAimPtb(DEFAULT_SPEC)).toBeCloseTo(8, 10);
    expect(assessQuality(0.3, 8, DEFAULT_SPEC).overall).toBe("ok");
    expect(assessQuality(0.31, 8, DEFAULT_SPEC).bsw.level).toBe("marginal");
    expect(assessQuality(0.3, 8.1, DEFAULT_SPEC).salt.level).toBe("marginal");
    expect(assessQuality(0.5, 8, DEFAULT_SPEC).bsw.level).toBe("off");
  });

  it("rejects a margin that leaves no room under spec", () => {
    expect(validateSpec(DEFAULT_SPEC)).toBeNull();
    expect(validateSpec({ ...DEFAULT_SPEC, bswMarginPctPoints: 0.5 })).not.toBeNull();
  });
});

describe("sweet spot", () => {
  it("sample: recommends 28 ppm with 30 and 32 supporting, U-shaped, high confidence", () => {
    const r = findSweetSpot(ROWS, DEFAULT_SPEC, CTX);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.recommendedDoseppm).toBe(28);
    expect(r.supportingDoses.slice(0, 2)).toEqual([30, 32]);
    expect(r.passingRun).toEqual({ fromppm: 28, toppm: 45 });
    expect(r.uShaped).toBe(true);
    expect(r.confidence).toBe("High");
    expect(r.qualityAtRecommended).toEqual({ bswPct: 0.24, saltPtb: 5.6 });
    const expected = (rateForDoseLPerDay(45, 40_000) - rateForDoseLPerDay(28, 40_000)) * 2.2 * 365;
    expect(r.potentialSavingKdPerYear).toBeCloseTo(expected, 6);
    expect(r.potentialSavingKdPerYear).toBeGreaterThan(86_000);
    expect(r.potentialSavingKdPerYear).toBeLessThan(87_000);
  });

  it("a dose passes only if every repeat passes", () => {
    const rows = [...ROWS, { doseppm: 28, bswPct: 0.35, saltPtb: 5 }];
    const g = groupByDose(rows, DEFAULT_SPEC).find((x) => x.doseppm === 28)!;
    expect(g.count).toBe(2);
    expect(g.passes).toBe(false);
    const r = findSweetSpot(rows, DEFAULT_SPEC, CTX);
    expect(r.ok && r.recommendedDoseppm).toBe(30);
  });

  it("insufficient evidence with fewer than 5 doses", () => {
    const r = findSweetSpot(ROWS.slice(0, 4), DEFAULT_SPEC, CTX);
    expect(r.ok).toBe(false);
  });

  it("insufficient evidence when even the lowest dose passes (no failing dose below)", () => {
    const r = findSweetSpot(ROWS.filter((x) => x.doseppm >= 28), DEFAULT_SPEC, CTX);
    expect(r.ok).toBe(false);
  });

  it("no U-shape claim when nothing fails above the passing run", () => {
    const r = findSweetSpot(ROWS.filter((x) => x.doseppm <= 45), DEFAULT_SPEC, CTX);
    expect(r.ok && r.uShaped).toBe(false);
  });

  it("bottle test for another point does not count", () => {
    const r = findSweetSpot(ROWS, DEFAULT_SPEC, { ...CTX, bottleTest: { injectionPointId: "other", optimumDoseppm: 28 } });
    expect(r.ok && r.bottleTestAgrees).toBeNull();
    expect(r.ok && r.confidence).toBe("Medium");
  });

  it("invalid rows block the recommendation", () => {
    const r = findSweetSpot([...ROWS, { doseppm: Number.NaN, bswPct: 0.2, saltPtb: 4 }], DEFAULT_SPEC, CTX);
    expect(r.ok).toBe(false);
  });

  it("no saving when the current dose is already at or below the recommendation", () => {
    const r = findSweetSpot(ROWS, DEFAULT_SPEC, { ...CTX, currentDoseppm: 26 });
    expect(r.ok && r.potentialSavingKdPerYear).toBe(0);
  });
});

describe("step-down plan", () => {
  const BASE: StepDownInput = {
    currentDoseppm: 45,
    targetDoseppm: 28,
    floorDoseppm: 28,
    stepFraction: 0.1,
    holdDays: 3,
    flowBblPerDay: 40_000,
    priceKdPerL: 2.2,
  };

  it("sample: five holds 40.5, 36.45, 32.805, 29.5245, 28 over 15 days", () => {
    expect(validateStepDown(BASE)).toEqual({});
    const p = planStepDown(BASE);
    expect(p.steps.map((s) => Number(s.doseppm.toFixed(4)))).toEqual([40.5, 36.45, 32.805, 29.5245, 28]);
    expect(p.totalDays).toBe(15);
    expect(p.steps[4].startDay).toBe(13);
    expect(p.trialSavingKd).toBeGreaterThan(0);
    expect(p.annualSavingAtEndKd).toBeCloseTo(
      (rateForDoseLPerDay(45, 40_000) - rateForDoseLPerDay(28, 40_000)) * 2.2 * 365,
      6,
    );
  });

  it("clamps at the engineer floor when it is above the target", () => {
    const p = planStepDown({ ...BASE, floorDoseppm: 33 });
    expect(p.stopDoseppm).toBe(33);
    expect(p.steps.at(-1)!.doseppm).toBe(33);
  });

  it("rejects bad inputs and too many steps", () => {
    expect(validateStepDown({ ...BASE, targetDoseppm: 50 }).targetDoseppm).toBeDefined();
    expect(validateStepDown({ ...BASE, stepFraction: 0 }).stepFraction).toBeDefined();
    expect(validateStepDown({ ...BASE, holdDays: 2.5 }).holdDays).toBeDefined();
    expect(validateStepDown({ ...BASE, stepFraction: 0.01, targetDoseppm: 5, floorDoseppm: 0 }).stepFraction).toBeDefined();
  });
});

describe("screening model", () => {
  const S: ScreeningInput = {
    inletWaterPct: 35,
    viscosityCp: 45,
    sampleTempC: 40,
    waterSalinityMgL: 150_000,
    apiGravity: 24,
    productionBblPerDay: 40_000,
    separatorTempC: 55,
    separationTimeMin: 25,
    currentDoseppm: 45,
    priceKdPerL: 2.2,
  };

  it("reference conditions give the base dose", () => {
    const r = screenDose({
      ...S,
      inletWaterPct: 20,
      viscosityCp: 20,
      separatorTempC: 60,
      waterSalinityMgL: 100_000,
      apiGravity: 30,
      separationTimeMin: 30,
    });
    expect(r.suggestedDoseppm).toBe(25);
    expect(r.factors.every((f) => Math.abs(f.multiplier - 1) < 1e-9)).toBe(true);
  });

  it("sample gives about 39 ppm, a test range, and consistent consumption", () => {
    const r = screenDose(S);
    expect(r.suggestedDoseppm).toBe(39);
    expect(r.testRange).toEqual({ fromppm: 27.5, toppm: 50.5 });
    expect(r.suggestedRateLPerDay).toBeCloseTo(rateForDoseLPerDay(39, 40_000), 9);
    expect(r.suggestedCostKdPerDay).toBeCloseTo(r.suggestedRateLPerDay * 2.2, 9);
    expect(r.changePct).toBeCloseTo((39 / 45 - 1) * 100, 9);
    // curve peaks at the suggested dose
    const peak = r.curve.reduce((m, p) => (p.separationPct > m.separationPct ? p : m));
    expect(Math.abs(peak.doseppm - 39)).toBeLessThan(3);
  });

  it("no percent change or cost when current dose is 0 / no price", () => {
    const r = screenDose({ ...S, currentDoseppm: 0, priceKdPerL: null });
    expect(r.changePct).toBeNull();
    expect(r.currentSeparationPct).toBeNull();
    expect(r.suggestedCostKdPerDay).toBeNull();
  });

  it("stays inside 5–150 ppm and validates ranges", () => {
    const hi = screenDose({ ...S, viscosityCp: 10_000, apiGravity: 5, inletWaterPct: 95, separationTimeMin: 1, separatorTempC: 5 });
    expect(hi.suggestedDoseppm).toBeLessThanOrEqual(150);
    expect(validateScreening({ ...S, productionBblPerDay: 0 }).productionBblPerDay).toBeDefined();
    expect(validateScreening({ ...S, priceKdPerL: null })).toEqual({});
  });
});

describe("review fixes (sweet spot and settings)", () => {
  it("salt-only failure above the run is not called over-treat on the BS&W curve", () => {
    const rows: HistoryRow[] = [
      { doseppm: 20, bswPct: 0.8, saltPtb: 12 },
      { doseppm: 24, bswPct: 0.25, saltPtb: 6 },
      { doseppm: 28, bswPct: 0.2, saltPtb: 5 },
      { doseppm: 32, bswPct: 0.2, saltPtb: 5 },
      { doseppm: 36, bswPct: 0.22, saltPtb: 9 },
    ];
    const r = findSweetSpot(rows, DEFAULT_SPEC, CTX);
    expect(r.ok && r.recommendedDoseppm).toBe(24);
    expect(r.ok && r.uShaped).toBe(false);
  });

  it("an untested gap ends the passing run", () => {
    const rows: HistoryRow[] = [
      { doseppm: 20, bswPct: 0.8, saltPtb: 12 },
      { doseppm: 25, bswPct: 0.25, saltPtb: 6 },
      { doseppm: 28, bswPct: 0.2, saltPtb: 5 },
      { doseppm: 30, bswPct: 0.2, saltPtb: 5 },
      { doseppm: 55, bswPct: 0.2, saltPtb: 5 },
    ];
    const r = findSweetSpot(rows, DEFAULT_SPEC, CTX);
    expect(r.ok && r.passingRun).toEqual({ fromppm: 25, toppm: 30 });
  });

  it("zero margins are rejected", () => {
    expect(validateSpec({ ...DEFAULT_SPEC, bswMarginPctPoints: 0 })).not.toBeNull();
    expect(validateSpec({ ...DEFAULT_SPEC, saltMarginFraction: 0 })).not.toBeNull();
  });
});

describe("sample used on the Dose Advisor page", () => {
  it("predicts 28.5 ppm, close to Sweet Spot's 28 ppm for GC-4 Manifold A", () => {
    const r = screenDose({
      inletWaterPct: 25,
      viscosityCp: 30,
      sampleTempC: 40,
      waterSalinityMgL: 150_000,
      apiGravity: 28,
      productionBblPerDay: 40_000,
      separatorTempC: 60,
      separationTimeMin: 30,
      currentDoseppm: 45,
      priceKdPerL: 2.2,
    });
    expect(r.suggestedDoseppm).toBe(28.5);
  });
});
