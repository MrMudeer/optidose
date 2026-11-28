// Input parsing helpers (no domain maths).

/**
 * Parse a user-typed number. Accepts "35000", "35,000", "0.12".
 * Commas are only allowed as correctly grouped thousands separators, so "0,12" or "2,2"
 * (decimal comma) are rejected instead of silently becoming 12 or 22. Empty / invalid → NaN.
 */
export function parseNumber(raw: string): number {
  const s = raw.trim();
  if (s === "") return Number.NaN;
  if (/^[+-]?\d+(\.\d+)?$/.test(s) || /^[+-]?\.\d+$/.test(s)) return Number(s);
  if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ""));
  return Number.NaN;
}

/** True when the text looks like a decimal comma (e.g. "0,12"), for a clearer error message. */
export function looksLikeDecimalComma(raw: string): boolean {
  return /^\s*[+-]?\d+,\d{1,2}\s*$/.test(raw) || /^\s*[+-]?\d+,\d{4,}\s*$/.test(raw);
}
