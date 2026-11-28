/**
 * Quality spec limits and safety margins. One source for every feature.
 * Defaults mirror data/settings-default.json.
 */
export type SpecSettings = {
  /** Max outlet BS&W (basic sediment & water), % by volume. Strict limit: value must be below it. */
  bswSpecPct: number;
  /** Max outlet salt, pounds per thousand barrels (PTB). Strict limit. */
  saltSpecPtb: number;
  /** BS&W safety margin in percentage points below spec (0.2 → aim ≤ 0.30 % when spec is 0.5 %). */
  bswMarginPctPoints: number;
  /** Salt safety margin as a fraction of spec (0.2 → aim ≤ 8 PTB when spec is 10 PTB). */
  saltMarginFraction: number;
};

export const DEFAULT_SPEC: SpecSettings = {
  bswSpecPct: 0.5,
  saltSpecPtb: 10,
  bswMarginPctPoints: 0.2,
  saltMarginFraction: 0.2,
};

/** Aim (inclusive) for BS&W: results at or below this keep the safety margin. */
export function bswAimPct(spec: SpecSettings): number {
  return spec.bswSpecPct - spec.bswMarginPctPoints;
}

/** Aim (inclusive) for salt. */
export function saltAimPtb(spec: SpecSettings): number {
  return spec.saltSpecPtb * (1 - spec.saltMarginFraction);
}

/** Returns an error message for impossible settings (e.g. a margin that leaves no room under spec), else null. */
export function validateSpec(spec: SpecSettings): string | null {
  if (!(spec.bswSpecPct > 0) || !(spec.saltSpecPtb > 0)) return "Spec limits must be above 0.";
  if (!(spec.bswMarginPctPoints >= 0) || !(spec.saltMarginFraction >= 0) || spec.saltMarginFraction >= 1) {
    return "Safety margins must be 0 or more (salt margin below 100 %).";
  }
  if (!(bswAimPct(spec) > 0)) return "The BS&W safety margin leaves no room below spec.";
  return null;
}
