import { MONTH_ABBR, monthNameLower } from "@/lib/calendar-names"
import type { MonthRange, PoolType } from "@/lib/day-map"
import { dayWord, formatDays, type NextBreak } from "@/lib/planning-view"
import { accrualWindowForDate, type ViewMode } from "@/lib/planning-utils"
import type { Accrual, AccrualWindow, PoolExpiry } from "@/lib/pool-rules"

/** The kinds of vacation day in Swedish: for one day, for several, and as a heading. */
export const KIND_WORDS: Record<PoolType, { one: string; many: string; title: string }> = {
  normal: { one: "vanlig", many: "vanliga", title: "Vanliga" },
  stored: { one: "sparad", many: "sparade", title: "Sparade" },
  extra: { one: "extra", many: "extra", title: "Extra" },
}
export const KINDS: readonly PoolType[] = ["normal", "stored", "extra"]

const parts = (key: string) => key.split("-").map(Number)
/** "3 dagar", "1 dag", "4,5 dagar" */
export const countDays = (n: number) => `${formatDays(n)} ${dayWord(n)}`
/** "2 vanliga", "1 sparad" */
export const kindCount = (pool: PoolType, n: number) => `${formatDays(n)} ${KIND_WORDS[pool][n === 1 ? "one" : "many"]}`
/** "a", "a och b", "a, b och c" */
export const joinSwedish = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} och ${items.at(-1)}`)

/** "25 juni" */
export function longDate(key: string): string {
  const [, m, d] = parts(key)
  return `${d} ${monthNameLower(m - 1)}`
}
/** "25 jun" */
export function shortDate(key: string): string {
  const [, m, d] = parts(key)
  return `${d} ${MONTH_ABBR[m - 1]}`
}
/** "31 dec 2027" */
export const shortDateYear = (key: string) => `${shortDate(key)} ${key.slice(0, 4)}`

/** "21 jun", "21–24 jun", "28 jun–2 jul" */
export function dateSpan(start: string, end: string): string {
  if (start === end) return shortDate(start)
  return start.slice(0, 7) === end.slice(0, 7) ? `${parts(start)[2]}–${shortDate(end)}` : `${shortDate(start)}–${shortDate(end)}`
}

/** "januari–november", or "januari" for a single month. */
export const monthSpan = (months: MonthRange[]): string =>
  [...new Set([months[0], months[months.length - 1]])].map((m) => monthNameLower(m.month)).join("–")

export function daysLeftSentence(left: number): string {
  if (left < 0) return `Du har planerat ${countDays(-left)} för mycket.`
  return left === 0 ? "Du har inga dagar kvar." : `Du har ${countDays(left)} kvar.`
}

/** Normal days that can't be used after the vacation year ends. */
export function endingSentence(atRisk: number, left: number, endKey: string): string {
  const which = atRisk < left ? `${formatDays(atRisk)} av dem` : atRisk === 1 ? "Den" : "De"
  return `${which} gäller till ${longDate(endKey)}.`
}

/** How a vacation year that is over turned out. */
export function pastSentence(left: number, year: string): string {
  if (left < 0) return `Du planerade ${countDays(-left)} för mycket ${year}.`
  return left === 0 ? `Du använde alla dina vanliga dagar ${year}.` : `${kindCount("normal", left)} ${dayWord(left)} blev över ${year}.`
}

/** Leftover days in the year they come from. */
export const savingSentence = (days: number, from: string, to: string) =>
  days === 0 ? `Inga dagar från ${from} sparas.` : `${countDays(days)} från ${from} sparas till ${to}.`
/** The same days once the year is over, or in the next one. */
export const savedSentence = (days: number, from: string) => `${countDays(days)} från ${from} är ${days === 1 ? "sparad" : "sparade"}.`
export const savedQuestion = (from: string) => `Har du redan lagt in dagarna från ${from}?`

export function nextSentence(next: NextBreak): string {
  if (next.kind === "none") return "Ingen ledighet är planerad."
  if (next.kind === "ongoing") return `${next.name} pågår till ${longDate(next.endKey)}.`
  return `${next.name} börjar om ${countDays(next.daysTo)}.`
}

/** "2027", or "2027/28" for a vacation year that reaches into the next calendar year. */
export function yearTitle(year: number, view: ViewMode, accrual: Accrual): string {
  if (view === "calendar") return String(year)
  const { end } = accrualWindowForDate(`${year}-12-31`, accrual.month, accrual.day)
  return end.startsWith(String(year)) ? String(year) : `${year}/${String(year + 1).slice(2)}`
}

/** What a way to show a year covers: "april 2027 till mars 2028". Dates are only written out when it starts mid-month. */
export function viewSpan(year: number, view: ViewMode, accrual: Accrual): string {
  if (view === "calendar") return `januari till december ${year}`
  const { start, end } = accrualWindowForDate(`${year}-12-31`, accrual.month, accrual.day)
  const say = (key: string) => `${accrual.day === 1 ? monthNameLower(parts(key)[1] - 1) : longDate(key)} ${key.slice(0, 4)}`
  return `${say(start)} till ${say(end)}`
}

export const normalDaysNote = (w: AccrualWindow) =>
  `Vanliga dagar gäller semesteråret ${longDate(w.start)} ${w.start.slice(0, 4)} till ${longDate(w.end)} ${w.end.slice(0, 4)}.`

/** "2" + "sparade kvar": the number is set in bold. */
export const legendParts = (pool: PoolType, left: number) => ({ count: formatDays(left), words: `${KIND_WORDS[pool][left === 1 ? "one" : "many"]} kvar` })

export const expiryLine = (e: PoolExpiry) => `${kindCount(e.pool, e.left)} ${dayWord(e.left)} går ut ${shortDateYear(e.date)}.`

const countWord = (n: number) => ({ 2: "två", 3: "tre" })[n] ?? String(n)

/** What a removed day in the middle leads to, or null when the vacation is still one. */
export function splitNote(parts: ReadonlyArray<{ start: string; end: string }>): string | null {
  if (parts.length < 2) return null
  const spans = parts.length > 3 ? "" : `: ${joinSwedish(parts.map((p) => dateSpan(p.start, p.end)))}`
  return `Blir ${countWord(parts.length)} ledigheter${spans}.`
}
export const splitToast = (label: string | null, parts: number) => `${label ?? "Ledigheten"} är delad i ${countWord(parts)}.`
