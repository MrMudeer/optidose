// Demulsifier products (data/sample-vendors.json) and which dose-response evidence exists for a product at a point.
import vendors from "@/data/sample-vendors.json";
import type { HistoryRow } from "@/lib/domain/sweet-spot";
import { historyFor, type Point } from "@/lib/points";

export type Product = { id: string; name: string; priceKdPerL: number; note: string };

export const PRODUCTS: Product[] = vendors.products.map((p) => ({
  id: p.id,
  name: p.name,
  priceKdPerL: p.priceKdPerL,
  note: p.note,
}));

export function findProduct(id: string | null | undefined): Product | null {
  return PRODUCTS.find((p) => p.id === id) ?? null;
}

export type ProductEvidence = {
  rows: HistoryRow[];
  bottleTest: { injectionPointId: string; optimumDoseppm: number } | null;
  source: "field history" | "bottle test";
};

/**
 * Evidence for a product at a point: the point's own field history for the product it already uses,
 * otherwise a bottle test of that product on this point's crude (if one was run). Null when there is none.
 */
export function evidenceFor(productId: string, point: Point): ProductEvidence | null {
  if (productId === point.product) {
    const h = historyFor(point.id);
    return h.rows.length ? { rows: h.rows, bottleTest: h.bottleTest, source: "field history" } : null;
  }
  const prod = vendors.products.find((p) => p.id === productId);
  if (!prod || vendors.protocol.injectionPointId !== point.id) return null;
  return {
    rows: prod.bottleTest.map((r) => ({ doseppm: r.doseppm, bswPct: r.residualBswPct, saltPtb: r.saltPtb })),
    bottleTest: null,
    source: "bottle test",
  };
}
