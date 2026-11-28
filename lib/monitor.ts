// Data access for the Performance Monitor: points + their lab history + coordinates.
import history from "@/data/lab-history.json";
import { POINTS, type Point } from "@/lib/points";

export type PointHistory = (typeof history.points)[number];

export type MonitorPoint = { point: Point; history: PointHistory; flowBblPerDay: number; priceKdPerL: number };

export const MONITOR_POINTS: MonitorPoint[] = history.points
  .map((h) => {
    const point = POINTS.find((p) => p.id === h.pointId);
    return point
      ? { point, history: h, flowBblPerDay: point.latest.flowBblPerDay, priceKdPerL: point.latest.priceKdPerL }
      : null;
  })
  .filter((x): x is MonitorPoint => x !== null);

export function monitorPoint(id: string): MonitorPoint | null {
  return MONITOR_POINTS.find((m) => m.point.id === id) ?? null;
}
