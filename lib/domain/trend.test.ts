import { describe, expect, it } from "vitest";
import history from "@/data/lab-history.json";
import { DEFAULT_SPEC } from "./settings";
import { comparePeriods, ruleVerdict, trendFor, type LabResult } from "./trend";

const base = (bsw: number[]): LabResult[] =>
  bsw.map((b, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, doseppm: 30, bswPct: b, saltPtb: 5, oilInWaterppm: 40 }));

describe("trend", () => {
  it("last 3 vs previous 3 with a 0.03 pp threshold", () => {
    expect(trendFor(base([0.3, 0.3, 0.3, 0.26, 0.26, 0.26]), DEFAULT_SPEC)!.status).toBe("improving");
    expect(trendFor(base([0.2, 0.2, 0.2, 0.23, 0.23, 0.23]), DEFAULT_SPEC)!.status).toBe("getting_worse");
    expect(trendFor(base([0.2, 0.2, 0.2, 0.22, 0.22, 0.22]), DEFAULT_SPEC)!.status).toBe("stable");
  });

  it("off spec overrides an improving trend", () => {
    expect(trendFor(base([0.9, 0.9, 0.9, 0.6, 0.55, 0.5]), DEFAULT_SPEC)!.status).toBe("off_spec");
  });

  it("needs at least 6 results", () => {
    expect(trendFor(base([0.2, 0.2, 0.2]), DEFAULT_SPEC)).toBeNull();
  });

  it("seed data mixes all four statuses", () => {
    const got = Object.fromEntries(history.points.map((p) => [p.pointId, trendFor(p.results, DEFAULT_SPEC)!.status]));
    expect(got).toEqual({
      "gc4-manifold-a": "stable",
      "gc7-manifold-a": "improving",
      "gc7-manifold-b": "stable",
      "gc7-manifold-c": "off_spec",
      "gc7-flowline-d": "off_spec",
      "gc7-desalter-inlet": "off_spec",
      "gc7-new-well-e": "getting_worse",
      "ahmadi-gcd-manifold-b": "stable",
      "umm-gudair-gc1-header-2": "getting_worse",
      "wafra-gcw1-manifold-a": "stable",
      "khafji-platform-a": "stable",
      "khafji-platform-b": "getting_worse",
    });
  });
});

describe("period comparison", () => {
  const p = history.points.find((x) => x.pointId === "gc7-manifold-a")!;
  it("before vs after the dose change", () => {
    const c = comparePeriods(p.results, "dose_change", p.doseChangeDate, 28_000, 2.2);
    expect(c.before!.count).toBe(3);
    expect(c.after!.count).toBe(5);
    expect(c.before!.doseppm).toBe(20);
    expect(c.after!.doseppm).toBe(23);
    expect(c.after!.bswPct).toBeLessThan(c.before!.bswPct);
  });

  it("last 2 weeks vs previous 2 weeks", () => {
    const c = comparePeriods(p.results, "two_weeks", p.doseChangeDate, 28_000, 2.2);
    expect(c.after!.to).toBe("2026-11-28");
    expect(c.after!.count).toBe(3);
    expect(c.before!.count).toBe(2);
  });

  it("rule verdict mentions the status", () => {
    const t = trendFor(p.results, DEFAULT_SPEC)!;
    const c = comparePeriods(p.results, "dose_change", p.doseChangeDate, 28_000, 2.2);
    expect(ruleVerdict(t, c, DEFAULT_SPEC, p.doseChangeNote)).toContain("improving");
  });
});
