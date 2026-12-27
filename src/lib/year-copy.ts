import type { Copy } from "@/lib/copy/sv"
import type { PoolType } from "@/lib/day-map"
import type { NextBreak } from "@/lib/planning-view"
import { accrualWindowForDate, type ViewMode } from "@/lib/planning-utils"
import type { Accrual } from "@/lib/pool-rules"

/** What decides which text to use. The texts themselves are in `copy/`. */

export const KINDS: readonly PoolType[] = ["normal", "stored", "extra"]

export function nextSentence(copy: Copy, next: NextBreak): string {
  if (next.kind === "none") return copy.year.nothingNext
  return next.kind === "ongoing" ? copy.year.ongoing(next.name, next.endKey) : copy.year.upcoming(next.name, next.daysTo)
}

/** "2027", or "2027/28" for a vacation year that reaches into the next calendar year. The same in every language. */
export function yearTitle(year: number, view: ViewMode, accrual: Accrual): string {
  if (view === "calendar") return String(year)
  const { end } = accrualWindowForDate(`${year}-12-31`, accrual.month, accrual.day)
  return end.startsWith(String(year)) ? String(year) : `${year}/${String(year + 1).slice(2)}`
}

/** What a way to show a year covers: "april 2027 till mars 2028". Dates are only written out when it starts mid-month. */
export function viewSpan(copy: Copy, year: number, view: ViewMode, accrual: Accrual): string {
  if (view === "calendar") return copy.calendar.fromTo(copy.month(0), `${copy.month(11)} ${year}`)
  const { start, end } = accrualWindowForDate(`${year}-12-31`, accrual.month, accrual.day)
  const say = (key: string) => `${accrual.day === 1 ? copy.month(Number(key.slice(5, 7)) - 1) : copy.longDate(key)} ${key.slice(0, 4)}`
  return copy.calendar.fromTo(say(start), say(end))
}

/** What a removed day in the middle leads to, or null when the vacation is still one. */
export function splitNote(copy: Copy, parts: ReadonlyArray<{ start: string; end: string }>): string | null {
  if (parts.length < 2) return null
  return copy.edit.split(parts.length, parts.length > 3 ? [] : parts.map((p) => copy.dateSpan(p.start, p.end)))
}
