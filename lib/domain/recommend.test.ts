import { describe, expect, it } from "vitest";
import { historyFor, POINTS } from "@/lib/points";
import { rateForDoseLPerDay } from "./dose";
import { recommendDose, type RecommendInput } from "./recommend";
import { DEFAULT_SPEC } from "./settings";

const gc4 = POINTS.find((p) => p.id === "gc4-manifold-a")!;
const h = historyFor(gc4.id);
const BASE: RecommendInput = {
  pointId: gc4.id,
  history: h.rows,
  bottleTest: h.bottleTest,
  typical: gc4.typical,
  today: {
    ...gc4.typical,
    productionBblPerDay: 40_000,
    currentDoseppm: 45,
    priceKdPerL: 2.2,
    currentPriceKdPerL: 2.2,
    outletBswPct: 0.22,
    outletSaltPtb: 5.3,
  },
};

describe("recommendDose", () => {
  it("typical conditions: recommends the lowest reliable dose from history (28 ppm) and a cut", () => {
    const r = recommendDose(BASE, DEFAULT_SPEC);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.recommendedDoseppm).toBe(28);
    expect(r.action).toBe("reduce");
    expect(r.annualChangeKd).toBeGreaterThan(86_000);
    expect(r.stepDown!.steps.at(-1)!.doseppm).toBe(28);
  });

  it("wetter crude today raises the dose, staying inside the tested passing range", () => {
    const r = recommendDose({ ...BASE, today: { ...BASE.today, inletWaterPct: 30 } }, DEFAULT_SPEC);
    expect(r.ok && r.recommendedDoseppm).toBe(29.5);
  });

  it("easier crude never goes below the evidence", () => {
    const r = recommendDose({ ...BASE, today: { ...BASE.today, inletWaterPct: 5, viscosityCp: 5, apiGravity: 40 } }, DEFAULT_SPEC);
    expect(r.ok && r.recommendedDoseppm).toBe(28);
    expect(r.ok && r.clampedToEvidence).toBe(true);
  });

  it("off spec while above the working dose: hold, never cut", () => {
    const r = recommendDose({ ...BASE, today: { ...BASE.today, outletBswPct: 0.6 } }, DEFAULT_SPEC);
    expect(r.ok && r.action).toBe("hold");
    expect(r.ok && r.recommendedDoseppm).toBe(45);
    expect(r.ok && r.stepDown).toBeNull();
  });

  it("off spec and under-dosed: increase", () => {
    const r = recommendDose({ ...BASE, today: { ...BASE.today, currentDoseppm: 20, outletBswPct: 0.9 } }, DEFAULT_SPEC);
    expect(r.ok && r.action).toBe("increase");
    expect(r.ok && r.recommendedDoseppm).toBe(28);
    expect(r.ok && r.annualChangeKd).toBeLessThan(0);
  });

  it("every seeded point has enough history for a recommendation", () => {
    for (const p of POINTS) {
      const hp = historyFor(p.id);
      const r = recommendDose(
        {
          pointId: p.id,
          history: hp.rows,
          bottleTest: hp.bottleTest,
          typical: p.typical,
          today: { ...p.typical, productionBblPerDay: p.latest.flowBblPerDay, currentDoseppm: 30, priceKdPerL: 2.2, currentPriceKdPerL: 2.2, outletBswPct: 0.2, outletSaltPtb: 5 },
        },
        DEFAULT_SPEC,
      );
      expect(r.ok, p.id).toBe(true);
    }
  });
});

describe("step plan from a recommendation", () => {
  it("never repeats the final dose (29.5 ppm case)", () => {
    const r = recommendDose({ ...BASE, today: { ...BASE.today, inletWaterPct: 30 } }, DEFAULT_SPEC);
    const doses = r.ok ? r.stepDown!.steps.map((s) => Math.round(s.doseppm * 10) / 10) : [];
    expect(new Set(doses).size).toBe(doses.length);
    expect(doses.at(-1)).toBe(29.5);
  });
});

import { sampleFields, toRecommendInput } from "@/lib/analysis-fields";

describe("product choice", () => {
  const sample = sampleFields(gc4, "2026-11-28");
  const run = (productId: string, price: string) => {
    const { input, evidence } = toRecommendInput({ ...sample, productId, priceKdPerL: price });
    return { r: recommendDose(input!, DEFAULT_SPEC), evidence };
  };

  it("current product (Vendor A) uses the field history: 29.5 ppm, same as before", () => {
    const { r, evidence } = run("A", "2.2");
    expect(evidence!.source).toBe("field history");
    expect(r.ok && r.recommendedDoseppm).toBe(29.5);
    expect(r.ok && r.action).toBe("reduce");
  });

  it("Vendor B uses its bottle test: lower dose, switch trial, saving priced at both products", () => {
    const { r, evidence } = run("B", "3.0");
    expect(evidence!.source).toBe("bottle test");
    expect(r.ok && r.action).toBe("switch");
    expect(r.ok && r.recommendedDoseppm).toBe(22);
    expect(r.ok && r.stepDown).toBeNull();
    // today: Vendor A 45 ppm at 2.2 KD/L; proposed: Vendor B 22 ppm at 3.0 KD/L
    const expected = (rateForDoseLPerDay(45, 40_000) * 2.2 - rateForDoseLPerDay(22, 40_000) * 3.0) * 365;
    expect(r.ok && r.annualChangeKd).toBeCloseTo(expected, 6);
  });

  it("a product with no evidence at a point gives no recommendation", () => {
    const other = POINTS.find((p) => p.id === "gc7-manifold-b")!;
    const { input, evidence } = toRecommendInput({ ...sampleFields(other, "2026-11-28"), productId: "C", priceKdPerL: "2.6" });
    expect(evidence).toBeNull();
    expect(recommendDose(input!, DEFAULT_SPEC).ok).toBe(false);
  });
});
