import { describe, expect, it } from "vitest";
import { annualCostKd, costPer1000BblKd, doseppm, rateForDoseLPerDay } from "./dose";
import { checkDose, validateDoseCheck, type DoseCheckInput } from "./dose-check";
import { assessQuality } from "./quality";
import { DEFAULT_SPEC } from "./settings";

const SAMPLE: DoseCheckInput = {
  rateLPerDay: 200,
  flowBblPerDay: 35_000,
  bswPct: 0.12,
  saltPtb: 4,
  priceKdPerL: 2.2,
  band: { minppm: 22, maxppm: 26 },
  referenceFlowBblPerDay: 35_000,
};

describe("dose maths", () => {
  it("computes ppm from L/day and bbl/day", () => {
    expect(doseppm(200, 35_000)).toBeCloseTo(35.94, 2);
  });

  it("rateForDose is the inverse of doseppm", () => {
    const rate = rateForDoseLPerDay(26, 35_000);
    expect(doseppm(rate, 35_000)).toBeCloseTo(26, 10);
    expect(rate).toBeCloseTo(144.68, 2);
  });

  it("annual cost = L/day × KD/L × 365", () => {
    expect(annualCostKd(200, 2.2)).toBeCloseTo(160_600, 6);
  });

  it("cost per 1,000 bbl = ppm × 0.158987 L × KD/L", () => {
    expect(costPer1000BblKd(30, 2.2)).toBeCloseTo(30 * 0.158987294928 * 2.2, 9);
  });

  it("rejects zero flow", () => {
    expect(() => doseppm(200, 0)).toThrow(RangeError);
  });
});

describe("quality vs spec", () => {
  it("ok below spec minus margin, marginal inside margin, off above spec", () => {
    expect(assessQuality(0.12, 4, DEFAULT_SPEC).overall).toBe("ok");
    expect(assessQuality(0.45, 4, DEFAULT_SPEC).overall).toBe("marginal");
    expect(assessQuality(0.12, 11, DEFAULT_SPEC).overall).toBe("off");
    expect(assessQuality(0.12, 11, DEFAULT_SPEC).inSpec).toBe(false);
  });
});

describe("checkDose", () => {
  it("sample: overdosed, 35.94 ppm, KD 160,600/yr, saving to band top", () => {
    const r = checkDose(SAMPLE, DEFAULT_SPEC);
    expect(r.status).toBe("overdosed");
    expect(r.doseppm).toBeCloseTo(35.94, 2);
    expect(r.annualCostKd).toBeCloseTo(160_600, 6);
    // (200 − 144.68 L/day) × 2.2 × 365
    expect(r.potentialSavingKdPerYear).toBeCloseTo((200 - rateForDoseLPerDay(26, 35_000)) * 2.2 * 365, 6);
    expect(r.quality.inSpec).toBe(true);
  });

  it("on target when in band and in spec", () => {
    const r = checkDose({ ...SAMPLE, rateLPerDay: rateForDoseLPerDay(24, 35_000) }, DEFAULT_SPEC);
    expect(r.status).toBe("on_target");
    expect(r.potentialSavingKdPerYear).toBeNull();
  });

  it("underdosed when below band and off spec", () => {
    const r = checkDose({ ...SAMPLE, rateLPerDay: 90, bswPct: 0.8 }, DEFAULT_SPEC);
    expect(r.status).toBe("underdosed");
  });

  it("over-treat suspected when above band and off spec", () => {
    const r = checkDose({ ...SAMPLE, rateLPerDay: 300, bswPct: 0.7 }, DEFAULT_SPEC);
    expect(r.status).toBe("over_treat_suspected");
    expect(r.potentialSavingKdPerYear).toBeNull();
  });

  it("wrong rate for flow when flow moved > 15 % and dose left the band", () => {
    // Pump still at the rate set for 35,000 bbl/day (24 ppm), but flow rose to 45,000.
    const rate = rateForDoseLPerDay(24, 35_000);
    const r = checkDose({ ...SAMPLE, rateLPerDay: rate, flowBblPerDay: 45_000 }, DEFAULT_SPEC);
    expect(r.status).toBe("wrong_rate_for_flow");
    expect(r.flowChangeFraction).toBeCloseTo(45_000 / 35_000 - 1, 9);
  });

  it("check process when in band but off spec", () => {
    const r = checkDose({ ...SAMPLE, rateLPerDay: rateForDoseLPerDay(24, 35_000), saltPtb: 14 }, DEFAULT_SPEC);
    expect(r.status).toBe("check_process");
  });

  it("unclassified when the point has no validated band", () => {
    const r = checkDose({ ...SAMPLE, band: null }, DEFAULT_SPEC);
    expect(r.status).toBe("unclassified");
    expect(r.potentialSavingKdPerYear).toBeNull();
  });
});

describe("validateDoseCheck", () => {
  it("accepts the sample", () => {
    expect(validateDoseCheck(SAMPLE)).toEqual({});
  });

  it("flags bad inputs per field", () => {
    const e = validateDoseCheck({ ...SAMPLE, flowBblPerDay: 0, bswPct: 120, rateLPerDay: Number.NaN, priceKdPerL: -1 });
    expect(Object.keys(e).sort()).toEqual(["bswPct", "flowBblPerDay", "priceKdPerL", "rateLPerDay"]);
  });
});

import seed from "@/data/injection-points.json";

describe("seed data covers every status", () => {
  it("each seeded point gets the expected status", () => {
    const got = Object.fromEntries(
      seed.points.map((p) => [
        p.id,
        checkDose({ ...p.latest, band: p.band, referenceFlowBblPerDay: p.referenceFlowBblPerDay }, DEFAULT_SPEC).status,
      ]),
    );
    expect(got).toEqual({
      "gc4-manifold-a": "overdosed",
      "gc7-manifold-a": "on_target",
      "gc7-manifold-b": "overdosed",
      "gc7-manifold-c": "underdosed",
      "gc7-flowline-d": "wrong_rate_for_flow",
      "gc7-desalter-inlet": "over_treat_suspected",
      "gc7-new-well-e": "unclassified",
      "ahmadi-gcd-manifold-b": "on_target",
      "umm-gudair-gc1-header-2": "on_target",
      "wafra-gcw1-manifold-a": "on_target",
      "khafji-platform-a": "on_target",
      "khafji-platform-b": "overdosed",
    });
  });
});

describe("review fixes", () => {
  it("spec limits are strict: 0.5 % BS&W and 10 PTB salt are off spec", () => {
    expect(assessQuality(0.5, 4, DEFAULT_SPEC).bsw.level).toBe("off");
    expect(assessQuality(0.12, 10, DEFAULT_SPEC).salt.level).toBe("off");
    expect(checkDose({ ...SAMPLE, bswPct: 0.5 }, DEFAULT_SPEC).status).toBe("over_treat_suspected");
  });

  it("no saving when overdosed but quality is inside the safety margin", () => {
    const r = checkDose({ ...SAMPLE, bswPct: 0.49 }, DEFAULT_SPEC);
    expect(r.status).toBe("overdosed");
    expect(r.potentialSavingKdPerYear).toBeNull();
  });

  it("does not blame flow when the pump rate was never in band (e.g. 0 L/day)", () => {
    const r = checkDose({ ...SAMPLE, rateLPerDay: 0, flowBblPerDay: 45_000, bswPct: 0.8 }, DEFAULT_SPEC);
    expect(r.status).toBe("underdosed");
  });

  it("rejects implausible magnitudes instead of showing fake numbers", () => {
    const e = validateDoseCheck({ ...SAMPLE, flowBblPerDay: 1e308, rateLPerDay: 1e308 });
    expect(e.flowBblPerDay).toBeDefined();
    expect(e.rateLPerDay).toBeDefined();
  });
});
