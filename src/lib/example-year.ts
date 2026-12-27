import { eachDay } from "@/lib/date-key"
import { buildDayMap, type DaySettings, type PlannedEntry } from "@/lib/day-calendar"
import type { PoolType } from "@/lib/day-map"
import type { NationalHoliday } from "@/lib/holidays"
import { buildMonths } from "@/lib/planning-utils"
import { derivePeriods } from "@/lib/planning-view"

/** The made-up year on the landing page. The dates are real, so the page needs neither login nor database. */
export const EXAMPLE_YEAR = 2027

const HOLIDAYS: NationalHoliday[] = [
  ["01-01", "Nyårsdagen"], ["01-06", "Trettondedag jul"], ["03-26", "Långfredagen"], ["03-28", "Påskdagen"],
  ["03-29", "Annandag påsk"], ["05-01", "Första maj"], ["05-06", "Kristi himmelsfärdsdag"], ["05-16", "Pingstdagen"],
  ["06-06", "Sveriges nationaldag"], ["06-25", "Midsommarafton"], ["06-26", "Midsommardagen"], ["11-06", "Alla helgons dag"],
  ["12-24", "Julafton"], ["12-25", "Juldagen"], ["12-26", "Annandag jul"], ["12-31", "Nyårsafton"],
].map(([day, name]) => ({ date: `${EXAMPLE_YEAR}-${day}`, name }))

const SETTINGS: DaySettings = { workingDays: [1, 2, 3, 4, 5], halfDayRule: "before_all", evesAreFullDaysOff: true }

/** The names are shown with `copy.example`. */
const VACATIONS: Array<[name: string, kind: PoolType, from: string, to: string]> = [
  ["Påsk i fjällen", "stored", "03-22", "03-24"],
  ["Påsk i fjällen", "extra", "03-25", "03-25"],
  ["Kristi himmel", "extra", "05-05", "05-07"],
  ["Sommar", "normal", "07-12", "07-30"],
  ["Sommar", "stored", "08-02", "08-06"],
  ["Höstlov", "normal", "11-01", "11-05"],
  ["Jul och nyår", "normal", "12-27", "12-30"],
]

export function exampleYear() {
  const months = buildMonths(EXAMPLE_YEAR, "calendar", { month: 1, day: 1 })
  const base = { months, settings: SETTINGS, holidays: HOLIDAYS, marks: new Map() }
  const empty = buildDayMap({ ...base, planned: [] })
  const planned: PlannedEntry[] = VACATIONS.flatMap(([label, poolType, from, to]) =>
    eachDay(`${EXAMPLE_YEAR}-${from}`, `${EXAMPLE_YEAR}-${to}`)
      .filter((date) => empty[date].baseState === "default" || empty[date].baseState === "half")
      .map((date) => ({ id: date, date, label, poolId: poolType, poolType })),
  )
  const dayMap = buildDayMap({ ...base, planned })
  return { months, dayMap, periods: derivePeriods(dayMap) }
}
