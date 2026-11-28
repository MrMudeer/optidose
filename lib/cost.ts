// Data wiring for Cost Intelligence: builds inputs from seeded data and calls lib/domain (no maths here).
import trialsData from "@/data/completed-trials.json";
import vendors from "@/data/sample-vendors.json";
import { pointCost, trialSaving, type PointCost, type Trial, type VendorInput } from "@/lib/domain/cost";
import { recommendDose } from "@/lib/domain/recommend";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { currentFor, historyFor, POINTS, type Point } from "@/lib/points";
import { findProduct } from "@/lib/products";

export type CostRow = PointCost & {
  point: Point;
  gatheringCentre: string;
  pointLabel: string;
  flowBblPerDay: number;
};

export function costRows(): CostRow[] {
  return POINTS.map((point) => {
    const cur = currentFor(point);
    const h = historyFor(point.id);
    const recommendation = h.rows.length
      ? recommendDose(
          {
            pointId: point.id,
            history: h.rows,
            bottleTest: h.bottleTest,
            typical: point.typical,
            today: {
              ...point.typical,
              productionBblPerDay: cur.flowBblPerDay,
              currentDoseppm: cur.doseppm,
              priceKdPerL: cur.priceKdPerL,
              currentPriceKdPerL: cur.priceKdPerL,
              outletBswPct: point.latest.bswPct,
              outletSaltPtb: point.latest.saltPtb,
            },
          },
          DEFAULT_SPEC,
        )
      : null;
    const pc = pointCost(
      {
        rateLPerDay: point.latest.rateLPerDay,
        flowBblPerDay: cur.flowBblPerDay,
        priceKdPerL: cur.priceKdPerL,
        currentBswPct: point.latest.bswPct,
        currentSaltPtb: point.latest.saltPtb,
        recommendation,
      },
      DEFAULT_SPEC,
    );
    const [gc, ...rest] = point.name.split(" · ");
    return { ...pc, point, gatheringCentre: gc, pointLabel: rest.join(" · ") || point.name, flowBblPerDay: cur.flowBblPerDay };
  });
}

export const TRIALS: Trial[] = trialsData.trials as Trial[];
export const trialSavings = () => TRIALS.map((t) => trialSaving(t, DEFAULT_SPEC));

export const SAMPLE_VENDORS = {
  vendors: vendors.products.map(
    (p): VendorInput => ({
      id: p.id,
      name: p.name,
      priceKdPerL: p.priceKdPerL,
      bottleTest: p.bottleTest.map((r) => ({ doseppm: r.doseppm, bswPct: r.residualBswPct, saltPtb: r.saltPtb })),
    }),
  ),
  raw: vendors.products,
  flowBblPerDay: vendors.flowBblPerDay,
  currentProductId: vendors.currentProductId,
  injectionPointId: vendors.protocol.injectionPointId,
  sample: vendors.protocol.sample,
  currentName: findProduct(vendors.currentProductId)?.name ?? vendors.currentProductId,
};
