export function gammaEOTF(e: number): number {
  return Math.pow(Math.max(e, 0.0), 2.2);
}
