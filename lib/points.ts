// Data access for injection points and their seeded history (no domain maths here beyond calling lib/domain).
import doseHistory from "@/data/dose-history.json";
import seed from "@/data/injection-points.json";
import sweetspot from "@/data/sample-sweetspot.json";
import { doseppm } from "@/lib/domain/dose";
import type { HistoryRow } from "@/lib/domain/sweet-spot";

export type Point = (typeof seed.points)[number];

export const POINTS: Point[] = seed.points;
export const DEFAULT_POINT_ID = "gc4-manifold-a";

/** Resolve a point id from the URL. Unknown or missing → the default sample point. */
export function resolvePoint(id: string | null | undefined): { point: Point; unknown: boolean } {
  const found = id ? POINTS.find((p) => p.id === id) : undefined;
  return {
    point: found ?? POINTS.find((p) => p.id === DEFAULT_POINT_ID)!,
    unknown: Boolean(id) && !found,
  };
}

export function findPoint(id: string | null | undefined): Point | null {
  return (id && POINTS.find((p) => p.id === id)) || null;
}

/** Limited lists for the dropdowns. */
export const COMPANIES: string[] = [...new Set(POINTS.map((p) => p.company))];
export const oilfieldsFor = (company: string): string[] => [
  ...new Set(POINTS.filter((p) => p.company === company).map((p) => p.oilfield)),
];
export const pointsFor = (company: string, oilfield: string): Point[] =>
  POINTS.filter((p) => p.company === company && p.oilfield === oilfield);

export type PointHistory = {
  rows: (HistoryRow & { date: string })[];
  bottleTest: { injectionPointId: string; optimumDoseppm: number; date: string } | null;
};

/** Past dose vs outlet results for a point (empty when none on file). */
export function historyFor(pointId: string): PointHistory {
  if (sweetspot.injectionPoint.id === pointId) {
    return {
      rows: sweetspot.history.map((h) => ({ date: h.date, doseppm: h.doseppm, bswPct: h.bswPct, saltPtb: h.saltPtb })),
      bottleTest: {
        injectionPointId: sweetspot.bottleTest.injectionPointId,
        optimumDoseppm: sweetspot.bottleTest.optimumDoseppm,
        date: sweetspot.bottleTest.date,
      },
    };
  }
  const h = doseHistory.points.find((x) => x.pointId === pointId);
  return { rows: h ? h.history : [], bottleTest: null };
}

/** Current operating values for a point from its latest record. */
export function currentFor(point: Point): { doseppm: number; flowBblPerDay: number; priceKdPerL: number } {
  return {
    doseppm: doseppm(point.latest.rateLPerDay, point.latest.flowBblPerDay),
    flowBblPerDay: point.latest.flowBblPerDay,
    priceKdPerL: point.latest.priceKdPerL,
  };
}
