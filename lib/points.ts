// Data access for injection points and their seeded history (no domain maths here beyond calling lib/domain).
import seed from "@/data/injection-points.json";
import sweetspot from "@/data/sample-sweetspot.json";
import { doseppm } from "@/lib/domain/dose";
import type { HistoryRow } from "@/lib/domain/sweet-spot";

export type Point = (typeof seed.points)[number];

export const POINTS: Point[] = seed.points;
export const DEFAULT_POINT_ID = "gc4-manifold-a";
export const SECOND_SAMPLE_POINT_ID = "gc7-manifold-b";

/** Resolve a point id from the URL. Unknown or missing → the default sample point. */
export function resolvePoint(id: string | null | undefined): { point: Point; unknown: boolean } {
  const found = id ? POINTS.find((p) => p.id === id) : undefined;
  return {
    point: found ?? POINTS.find((p) => p.id === DEFAULT_POINT_ID)!,
    unknown: Boolean(id) && !found,
  };
}

export type PointHistory = {
  rows: HistoryRow[];
  bottleTest: { injectionPointId: string; optimumDoseppm: number; date: string } | null;
  product: string | null;
};

/** Seeded dose-response history for a point, or an empty history when none is on file. */
export function historyFor(pointId: string): PointHistory {
  if (sweetspot.injectionPoint.id === pointId) {
    return {
      rows: sweetspot.history.map((h) => ({ doseppm: h.doseppm, bswPct: h.bswPct, saltPtb: h.saltPtb })),
      bottleTest: {
        injectionPointId: sweetspot.bottleTest.injectionPointId,
        optimumDoseppm: sweetspot.bottleTest.optimumDoseppm,
        date: sweetspot.bottleTest.date,
      },
      product: sweetspot.injectionPoint.product,
    };
  }
  return { rows: [], bottleTest: null, product: null };
}

/** Current operating values for a point from its latest record. */
export function currentFor(point: Point): { doseppm: number; flowBblPerDay: number; priceKdPerL: number } {
  return {
    doseppm: doseppm(point.latest.rateLPerDay, point.latest.flowBblPerDay),
    flowBblPerDay: point.latest.flowBblPerDay,
    priceKdPerL: point.latest.priceKdPerL,
  };
}
