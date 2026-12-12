/**
 * Rounds a monetary amount to 2 decimal places to avoid IEEE-754 floating-point drift.
 */
export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
