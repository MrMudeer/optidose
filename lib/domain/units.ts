/** Litres in one US oil barrel (exact by definition: 42 US gal × 3.785411784 L). */
export const L_PER_BBL = 158.987294928;

export const DAYS_PER_YEAR = 365;

/** Round to a fixed number of decimals (display helper for domain results). */
export function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}
