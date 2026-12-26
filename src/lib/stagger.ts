const STEP_MS = 45
const LONGEST_MS = 500

/** When each day appears, in ms, so that they come one after another. Many days come closer together, never slower. */
export function staggered(dates: string[], { start, longest = LONGEST_MS }: { start: number; longest?: number }): ReadonlyMap<string, number> {
  const step = Math.min(STEP_MS, longest / Math.max(1, dates.length - 1))
  return new Map([...dates].sort().map((date, i) => [date, Math.round(start + i * step)]))
}
