import type { SpecSettings } from "./settings";

/**
 * ok       = at or below spec minus safety margin
 * marginal = within spec, but inside the safety margin
 * off      = at or above spec (spec is a strict "<" limit: BS&W < 0.5 %, salt < 10 PTB)
 */
export type QualityLevel = "ok" | "marginal" | "off";

export type MetricQuality = {
  value: number;
  spec: number;
  /** Spec × (1 − margin): the level we aim to stay under. */
  target: number;
  level: QualityLevel;
};

export type QualityResult = {
  bsw: MetricQuality;
  salt: MetricQuality;
  /** Worst of the two metrics. */
  overall: QualityLevel;
  /** True when both metrics are within spec (ok or marginal). */
  inSpec: boolean;
};

export function metricQuality(value: number, spec: number, marginFraction: number): MetricQuality {
  const target = spec * (1 - marginFraction);
  const level: QualityLevel = value >= spec ? "off" : value > target ? "marginal" : "ok";
  return { value, spec, target, level };
}

const RANK: Record<QualityLevel, number> = { ok: 0, marginal: 1, off: 2 };

export function worstLevel(a: QualityLevel, b: QualityLevel): QualityLevel {
  return RANK[a] >= RANK[b] ? a : b;
}

export function assessQuality(bswPct: number, saltPtb: number, spec: SpecSettings): QualityResult {
  const bsw = metricQuality(bswPct, spec.bswSpecPct, spec.safetyMarginFraction);
  const salt = metricQuality(saltPtb, spec.saltSpecPtb, spec.safetyMarginFraction);
  const overall = worstLevel(bsw.level, salt.level);
  return { bsw, salt, overall, inSpec: overall !== "off" };
}
