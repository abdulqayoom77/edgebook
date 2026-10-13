export function priceDistance(a: number, b: number): number {
  return Math.abs(a - b);
}

/** Convert a raw price distance into "pips" using the configured pip size. */
export function toPips(distance: number, pipSize: number): number {
  if (!pipSize) return 0;
  return distance / pipSize;
}

export function formatPips(pips: number): string {
  const rounded = Math.round(pips * 10) / 10;
  return `${rounded}`;
}
