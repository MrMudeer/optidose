import { describe, expect, it } from "vitest";
import vendors from "@/data/sample-vendors.json";
import { costPer1000BblKd } from "./dose";
import {
  annualChemicalCostKd,
  averageCostPer1000BblKd,
  compareVendors,
  savingsSplit,
  topOpportunities,
  trialSaving,
  validatedSavingsKdPerYear,
  type Trial,
} from "./cost";
import { DEFAULT_SPEC } from "./settings";

const VENDORS = vendors.products.map((p) => ({
  id: p.id,
  name: p.name,
  priceKdPerL: p.priceKdPerL,
  bottleTest: p.bottleTest.map((r) => ({ doseppm: r.doseppm, bswPct: r.residualBswPct, saltPtb: r.saltPtb })),
}));

describe("cost basics", () => {
  it("annual chemical cost = L/day × 365 × KD/L", () => {
    expect(annualChemicalCostKd(100, 2.2)).toBeCloseTo(80_300, 6);
  });
  it("cost per 1,000 bbl = ppm × 0.158987 × KD/L (38 ppm at KD 2.2 → 13.29)", () => {
    expect(costPer1000BblKd(38, 2.2)).toBeCloseTo(13.29, 2);
  });
  it("average cost per 1,000 bbl is flow weighted", () => {
    expect(averageCostPer1000BblKd([{ annualCostKd: 365 * 10, flowBblPerDay: 1000 }])).toBeCloseTo(10, 9);
    expect(averageCostPer1000BblKd([])).toBe(0);
  });
});

describe("validated savings", () => {
  const base: Trial = {
    pointId: "x",
    status: "completed",
    fromDoseppm: 30,
    toDoseppm: 24,
    flowBblPerDay: 25_000,
    priceKdPerL: 2.2,
    bswPctAfter: 0.15,
    saltPtbAfter: 4.2,
  };
  it("annualises a completed, in-spec step-down", () => {
    // 6 ppm × 25,000 bbl × 158.987 L / 1e6 = 23.85 L/day × 2.2 × 365
    expect(trialSaving(base, DEFAULT_SPEC).savingKdPerYear).toBeCloseTo(19_150, 0);
  });
  it("ignores in-progress trials and trials that went off spec", () => {
    expect(trialSaving({ ...base, status: "in-progress" }, DEFAULT_SPEC).counted).toBe(false);
    expect(trialSaving({ ...base, bswPctAfter: 0.6 }, DEFAULT_SPEC).counted).toBe(false);
    expect(trialSaving({ ...base, saltPtbAfter: 11 }, DEFAULT_SPEC).counted).toBe(false);
    expect(validatedSavingsKdPerYear([base, { ...base, status: "planned" }], DEFAULT_SPEC)).toBeCloseTo(19_150, 0);
  });
});

describe("savings split", () => {
  it("dose + product = total", () => {
    const s = savingsSplit(30_000, 10_000);
    expect(s.totalKd).toBe(40_000);
    expect(s.doseShare).toBe(0.75);
    expect(savingsSplit(0, 0).doseShare).toBe(0);
  });
});

describe("top opportunities", () => {
  it("returns the biggest savings first, skipping zeros", () => {
    expect(topOpportunities([5, 0, 9, 1, 3, 7, 2], 5)).toEqual([2, 5, 0, 4, 6]);
  });
});

describe("vendor comparison (sample-vendors.json)", () => {
  const c = compareVendors(
    VENDORS,
    { flowBblPerDay: 40_000, currentProductId: "A", injectionPointId: "gc4-manifold-a" },
    DEFAULT_SPEC,
  );
  const by = (id: string) => c.vendors.find((v) => v.id === id)!;
  it("finds sweet spots A 38, B 21, C 30 ppm", () => {
    expect(by("A").sweetSpotppm).toBe(38);
    expect(by("B").sweetSpotppm).toBe(21);
    expect(by("C").sweetSpotppm).toBe(30);
  });
  it("ranks by cost per 1,000 bbl: B 10.02 < C 12.40 < A 13.29", () => {
    expect(by("B").costPer1000BblKd).toBeCloseTo(10.02, 2);
    expect(by("C").costPer1000BblKd).toBeCloseTo(12.4, 2);
    expect(by("A").costPer1000BblKd).toBeCloseTo(13.29, 2);
    expect([by("B").rank, by("C").rank, by("A").rank]).toEqual([1, 2, 3]);
    expect(c.cheapest!.id).toBe("B");
  });
  it("yearly saving vs current product A at 40,000 bbl/day", () => {
    const expected = ((costPer1000BblKd(38, 2.2) - costPer1000BblKd(21, 3.0)) * 40_000 * 365) / 1000;
    expect(c.annualSavingVsCurrentKd).toBeCloseTo(expected, 6);
    expect(c.annualSavingVsCurrentKd).toBeGreaterThan(47_000);
  });
  it("sweet-spot quality is within the aim", () => {
    for (const v of c.vendors) expect(v.bswPctAtSweetSpot!).toBeLessThanOrEqual(0.3);
  });
});
