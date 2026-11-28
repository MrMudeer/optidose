/** Display formatting only (no domain maths). */
export function fmtNum(n: number, decimals = 0): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function fmtKd(n: number): string {
  return `KD ${fmtNum(n, 0)}`;
}
