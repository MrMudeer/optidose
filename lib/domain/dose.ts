import { DAYS_PER_YEAR, L_PER_BBL } from "./units";

/**
 * Actual dose in ppm (by volume) = demulsifier rate ÷ wet-crude rate × 1,000,000,
 * with both rates in litres per day.
 */
export function doseppm(rateLPerDay: number, flowBblPerDay: number): number {
  if (!(flowBblPerDay > 0)) throw new RangeError("Wet-crude flow must be greater than 0");
  if (!(rateLPerDay >= 0)) throw new RangeError("Demulsifier rate must be 0 or more");
  return (rateLPerDay / (flowBblPerDay * L_PER_BBL)) * 1_000_000;
}

/** Pump rate (L/day) that gives `doseppm` at the given wet-crude flow. Inverse of doseppm(). */
export function rateForDoseLPerDay(doseppmValue: number, flowBblPerDay: number): number {
  return (doseppmValue * flowBblPerDay * L_PER_BBL) / 1_000_000;
}

/** Yearly chemical cost in KD. */
export function annualCostKd(rateLPerDay: number, priceKdPerL: number): number {
  return rateLPerDay * priceKdPerL * DAYS_PER_YEAR;
}

/** Chemical cost in KD per 1,000 bbl of wet crude treated at a given dose. */
export function costPer1000BblKd(doseppmValue: number, priceKdPerL: number): number {
  // 1,000 bbl × L_PER_BBL litres × dose/1e6 = litres of chemical per 1,000 bbl
  return ((doseppmValue * 1000 * L_PER_BBL) / 1_000_000) * priceKdPerL;
}
