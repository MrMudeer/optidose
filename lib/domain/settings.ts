/** Quality spec limits and safety margins. Shared by every feature. */
export type SpecSettings = {
  /** Max outlet BS&W (basic sediment & water), % by volume. */
  bswSpecPct: number;
  /** Max outlet salt, pounds per thousand barrels (PTB). */
  saltSpecPtb: number;
  /** Safety margin below spec, as a fraction (0.2 = keep results at or below 80 % of spec). */
  safetyMarginFraction: number;
};

export const DEFAULT_SPEC: SpecSettings = {
  bswSpecPct: 0.5,
  saltSpecPtb: 10,
  safetyMarginFraction: 0.2,
};
