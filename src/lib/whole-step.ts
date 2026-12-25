/** The next whole number up or down, never past the limits: 4,5 steps to 4 or 5. */
export function stepWhole(value: number, by: 1 | -1, min: number, max: number): number {
  const next = by === 1 ? Math.floor(value) + 1 : Math.ceil(value) - 1
  if (by === 1) return next > max ? value : next
  return next < min ? value : next
}
