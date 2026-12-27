import { addDays, dayOfWeek, eachDay } from "@/lib/date-key"
import { isFree, type PoolType } from "@/lib/day-map"
import { assignDays, inclusiveDayCount, PLAN_ORDER } from "@/lib/pool-rules"
import type { YearData } from "@/lib/year-data-loader"

/** Dates where red days make few vacation days give a long time off. Pure and safe in client components. */
export type Suggestion = {
  /** What it's named after, in Swedish like all holidays in the code. Shown with `copy.occasion`. */
  name: string
  /** The first and last vacation day. */
  from: string
  to: string
  /** The whole stretch off, free days around the vacation included. */
  start: string
  end: string
  cost: number
  daysOff: number
  /** The kind each vacation day would use. */
  picks: Record<string, PoolType>
}
/** The suggestions for one length, in date order. */
export type SuggestionGroup = { length: SuggestionLength; suggestions: Suggestion[] }
export type SuggestionLength = "weekend" | "week" | "fortnight"

const LENGTHS: Array<{ length: SuggestionLength; min: number; max: number }> = [
  { length: "weekend", min: 4, max: 8 },
  { length: "week", min: 9, max: 13 },
  { length: "fortnight", min: 14, max: 18 },
]
const SHORTEST = LENGTHS[0].min
const LONGEST = LENGTHS[LENGTHS.length - 1].max
/** Fewer days off than this per vacation day isn't worth pointing out. */
const MIN_DAYS_OFF_PER_DAY = 2

/** The most days off in a row that `cost` vacation days give when there are no red days. */
export function ordinaryDaysOff(cost: number, workingDays: readonly number[]): number {
  const week = [...workingDays].sort((a, b) => a - b)
  const workday = (i: number) => week[i % week.length] + 7 * Math.floor(i / week.length)
  return Math.max(...week.map((_, i) => workday(i + cost + 1) - workday(i) - 1))
}

/** What a red day or free eve belongs to. Any other goes by its own name. */
const OCCASIONS: Record<string, string> = {
  Julafton: "Jul",
  Juldagen: "Jul",
  "Annandag jul": "Jul",
  Nyårsafton: "Nyår",
  Nyårsdagen: "Nyår",
  "Trettondedag jul": "Trettonhelgen",
  Långfredagen: "Påsk",
  Påskdagen: "Påsk",
  "Annandag påsk": "Påsk",
  "Kristi himmelsfärdsdag": "Kristi himmelsfärd",
  Midsommarafton: "Midsommar",
  Midsommardagen: "Midsommar",
  "Sveriges nationaldag": "Nationaldagen",
}
/** When a stretch holds several, the first of these names it. */
const NAME_ORDER = ["Jul", "Trettonhelgen", "Nyår", "Påsk", "Kristi himmelsfärd", "Midsommar", "Nationaldagen"]

function nameOf(holidays: string[]): string {
  const found = holidays.map((h) => OCCASIONS[h] ?? h)
  if (found.includes("Jul") && found.includes("Nyår")) return "Jul och nyår"
  return NAME_ORDER.find((n) => found.includes(n)) ?? found[0] ?? "Ledighet"
}

type Candidate = Suggestion & { saves: number; halfDays: number }

/** Most vacation days saved, then most days off per vacation day, then fewest half-days used, then earliest. */
const byValue = (a: Candidate, b: Candidate) =>
  b.saves - a.saves || b.daysOff / b.cost - a.daysOff / a.cost || a.halfDays - b.halfDays || a.from.localeCompare(b.from)

export function suggestVacations({ data, todayKey, startKey, endKey }: {
  data: Pick<YearData, "settings" | "dayMap" | "pools" | "planned" | "missingHolidays">
  todayKey: string
  /** The first and last date on screen. The first vacation day has to be one of them. */
  startKey: string
  endKey: string
}): SuggestionGroup[] {
  const { settings, dayMap, pools, planned, missingHolidays } = data
  const { workingDays } = settings
  // Without every red day the numbers could be wrong.
  if (missingHolidays || workingDays.length === 0) return []

  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const maxCost = Math.floor(LONGEST / MIN_DAYS_OFF_PER_DAY)
  const ordinary = Array.from({ length: LONGEST + 1 }, (_, cost) => (cost === 0 ? 0 : ordinaryDaysOff(cost, workingDays)))
  /** What the same time off would cost without red days, minus what it costs now. */
  const savedBy = (cost: number, daysOff: number) => ordinary.findIndex((d) => d >= daysOff) - cost

  const workdays = Object.keys(dayMap).filter((d) => !isFree(dayMap[d])).sort()
  const first = todayKey > startKey ? todayKey : startKey
  const candidates: Candidate[] = []

  // A vacation is a run of workdays, and the time off reaches from the workday before it to the workday after it.
  for (let i = 1; i < workdays.length; i++) {
    if (workdays[i] < first || workdays[i] > endKey) continue
    for (let cost = 1; cost <= maxCost && i + cost < workdays.length; cost++) {
      const [before, after] = [workdays[i - 1], workdays[i + cost]]
      const [start, end] = [addDays(before, 1), addDays(after, -1)]
      const daysOff = inclusiveDayCount(start, end)
      if (daysOff > LONGEST) break
      const saves = savedBy(cost, daysOff)
      if (daysOff < SHORTEST || daysOff < cost * MIN_DAYS_OFF_PER_DAY || saves < 1) continue
      if (eachDay(before, after).some((d) => dayMap[d].plannedId)) continue

      const vacation = workdays.slice(i, i + cost)
      const { assignments, missing } = assignDays(vacation.map((date) => ({ date, poolTypes: PLAN_ORDER })), pools, planned, accrual)
      if (missing.length > 0) continue

      const holidays = eachDay(start, end).flatMap((d) => {
        const { baseState, holidayName } = dayMap[d]
        return baseState === "holiday" && holidayName && workingDays.includes(dayOfWeek(d)) ? [holidayName] : []
      })
      candidates.push({
        name: nameOf(holidays),
        from: vacation[0],
        to: vacation[cost - 1],
        start,
        end,
        cost,
        daysOff,
        picks: Object.fromEntries(assignments.map((a) => [a.date, a.poolType])),
        saves,
        halfDays: vacation.filter((d) => dayMap[d].baseState === "half").length,
      })
    }
  }

  candidates.sort(byValue)
  return LENGTHS.flatMap(({ length, min, max }) => {
    const chosen: Candidate[] = []
    for (const c of candidates) {
      if (c.daysOff < min || c.daysOff > max) continue
      if (!chosen.some((o) => c.start <= o.end && c.end >= o.start)) chosen.push(c)
    }
    if (chosen.length === 0) return []
    const suggestions = chosen
      .sort((a, b) => a.from.localeCompare(b.from))
      .map(({ name, from, to, start, end, cost, daysOff, picks }) => ({ name, from, to, start, end, cost, daysOff, picks }))
    return [{ length, suggestions }]
  })
}
