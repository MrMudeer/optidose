import { bswAimPct, saltAimPtb, type SpecSettings } from "./settings";

/**
 * ok       = at or below the aim (spec minus safety margin)
 * marginal = below spec, but above the aim (inside the safety margin)
 * off      = at or above spec (spec is a strict "<" limit: BS&W < 0.5 %, salt < 10 PTB)
 */
export type QualityLevel = "ok" | "marginal" | "off";

export type MetricQuality = {
  value: number;
  spec: number;
  /** The aim: the level we stay at or under to keep the safety margin. */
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

export function metricQuality(value: number, spec: number, target: number): MetricQuality {
  const level: QualityLevel = value >= spec ? "off" : value > target ? "marginal" : "ok";
  return { value, spec, target, level };
}

const RANK: Record<QualityLevel, number> = { ok: 0, marginal: 1, off: 2 };

export function worstLevel(a: QualityLevel, b: QualityLevel): QualityLevel {
  return RANK[a] >= RANK[b] ? a : b;
}

/** True when both results keep the safety margin (inclusive aim). */
export function meetsAim(bswPct: number, saltPtb: number, spec: SpecSettings): boolean {
  return bswPct <= bswAimPct(spec) && saltPtb <= saltAimPtb(spec);
}

export function assessQuality(bswPct: number, saltPtb: number, spec: SpecSettings): QualityResult {
  const bsw = metricQuality(bswPct, spec.bswSpecPct, bswAimPct(spec));
  const salt = metricQuality(saltPtb, spec.saltSpecPtb, saltAimPtb(spec));
  const overall = worstLevel(bsw.level, salt.level);
  return { bsw, salt, overall, inSpec: overall !== "off" };
}
