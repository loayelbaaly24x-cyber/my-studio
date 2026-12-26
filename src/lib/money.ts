/** Exact decimal sums using integer cents. */
export function sumMoney(values: (number | string | null | undefined)[]): number {
  return values.reduce<number>((acc, v) => acc + Math.round(Number(v ?? 0) * 100), 0) / 100;
}
