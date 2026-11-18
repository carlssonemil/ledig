import { sql } from "@/lib/db"
import { addDays, dayOfWeek } from "@/lib/date-key"

const COUNTRY_CODE = "SE"
/** Sweden has 13+ public holidays a year; fewer means a partial/failed response. */
const MIN_HOLIDAYS_PER_YEAR = 12

export interface NationalHoliday {
  date: string
  name: string
}

export type HalfDayRule = "before_all" | "before_select" | "manual"

export class HolidayFetchError extends Error {
  constructor(public readonly year: number, message: string) {
    super(`Could not load holidays for ${year}: ${message}`)
    this.name = "HolidayFetchError"
  }
}

/** True when the list looks like a full year (enough rows, all inside `year`, with Jan 1 and Dec 25). */
export function isCompleteYear(year: number, holidays: NationalHoliday[]): boolean {
  const dates = new Set(holidays.map((h) => h.date))
  return (
    dates.size >= MIN_HOLIDAYS_PER_YEAR &&
    holidays.every((h) => h.date.startsWith(`${year}-`)) &&
    dates.has(`${year}-01-01`) &&
    dates.has(`${year}-12-25`)
  )
}

/**
 * Swedish holidays for `year`: from the DB cache when it holds a complete year, otherwise fetched from
 * Nager.Date and cached. Throws HolidayFetchError on failure; bad or partial data is never cached.
 */
export async function getHolidays(year: number): Promise<NationalHoliday[]> {
  const cached = (await sql`
    SELECT date::text AS date, name
    FROM national_holidays
    WHERE date >= ${`${year}-01-01`}::date AND date <= ${`${year}-12-31`}::date
    ORDER BY date
  `) as NationalHoliday[]

  if (isCompleteYear(year, cached)) return cached
  return fetchAndCacheHolidays(year)
}

/** Years whose holidays are needed to classify [startKey, endKey]: the range's years plus the next one (Dec 31 eve needs Jan 1). */
export function yearsForRange(startKey: string, endKey: string): number[] {
  const first = Number(startKey.slice(0, 4))
  const last = Number(endKey.slice(0, 4)) + 1
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

/**
 * Holidays for every year a date range touches (including year+1 for eves). Never throws: years that
 * could not be loaded are listed in `failedYears` so callers can warn instead of showing wrong days silently.
 */
export async function getHolidaysForRange(
  startKey: string,
  endKey: string,
): Promise<{ holidays: NationalHoliday[]; failedYears: number[] }> {
  const years = yearsForRange(startKey, endKey)
  const results = await Promise.allSettled(years.map((y) => getHolidays(y)))
  const holidays: NationalHoliday[] = []
  const failedYears: number[] = []
  results.forEach((r, i) => {
    if (r.status === "fulfilled") holidays.push(...r.value)
    else failedYears.push(years[i])
  })
  return { holidays, failedYears }
}

async function fetchAndCacheHolidays(year: number): Promise<NationalHoliday[]> {
  let raw: unknown
  try {
    const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${COUNTRY_CODE}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    raw = await res.json()
  } catch (e) {
    throw new HolidayFetchError(year, e instanceof Error ? e.message : String(e))
  }

  const holidays = parseNagerResponse(raw)
  if (!isCompleteYear(year, holidays)) throw new HolidayFetchError(year, "incomplete response")

  await sql`
    INSERT INTO national_holidays (date, name)
    SELECT * FROM unnest(${holidays.map((h) => h.date)}::date[], ${holidays.map((h) => h.name)}::text[])
    ON CONFLICT (date) DO UPDATE SET name = EXCLUDED.name
  `
  return holidays
}

/** Validates the Nager.Date payload and de-duplicates by date. Malformed rows are dropped. */
export function parseNagerResponse(raw: unknown): NationalHoliday[] {
  if (!Array.isArray(raw)) return []
  const byDate = new Map<string, string>()
  for (const h of raw) {
    const date = h?.date
    const name = h?.localName || h?.name
    // Nager may tag non-red entries (Observance etc.); keep only public holidays when types are given.
    if (Array.isArray(h?.types) && !h.types.includes("Public")) continue
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && typeof name === "string" && name) {
      if (!byDate.has(date)) byDate.set(date, name)
    }
  }
  return [...byDate].map(([date, name]) => ({ date, name })).sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * For the "before_select" rule, returns true for the specific holidays whose
 * preceding day should be treated as a half-day eve.
 *
 * Included:
 * - Christmas Day (Dec 25) → Dec 24
 * - New Year's Day (Jan 1) → Dec 31
 * - Midsummer Day (Saturday Jun 20–26) → preceding Friday
 * - Good Friday (always a Friday in Mar/Apr) → Maundy Thursday
 * - International Workers' Day (May 1), only when Apr 30 falls on a Friday → Apr 30
 */
function isSelectHoliday(holiday: NationalHoliday): boolean {
  const [, m, d] = holiday.date.split("-").map(Number)
  const dow = dayOfWeek(holiday.date)

  if (m === 12 && d === 25) return true
  if (m === 1 && d === 1) return true
  if (isMidsummerDay(holiday.date)) return true
  if (((m === 3 && d >= 20) || (m === 4 && d <= 23)) && dow === 5) return true // Good Friday
  if (m === 5 && d === 1 && dayOfWeek(addDays(holiday.date, -1)) === 5) return true
  return false
}

/** Midsummer Day: the Saturday between Jun 20 and 26. */
function isMidsummerDay(date: string): boolean {
  const [, m, d] = date.split("-").map(Number)
  return m === 6 && d >= 20 && d <= 26 && dayOfWeek(date) === 6
}

/**
 * The half day belonging to a red day (national holiday), keyed on the red day's weekday:
 * Tue-Sat -> the eve (day before) itself; Sunday -> the preceding Friday (the eve is Saturday);
 * Monday -> none (the eve is a Sunday, it cancels out).
 */
export function halfDayDateForHoliday(holidayDate: string): string | null {
  switch (dayOfWeek(holidayDate)) {
    case 0:
      return addDays(holidayDate, -2)
    case 1:
      return null
    default:
      return addDays(holidayDate, -1)
  }
}

/** Observances such as Julafton/Nyårsafton/Midsommarafton are not red days and never trigger an eve. */
function isRedDay(h: NationalHoliday): boolean {
  return !/afton$/i.test(h.name.trim())
}

/**
 * Half-day dates mapped to the name of the holiday they precede. Empty when half days are disabled or the
 * rule is "manual". Dates that are non-working days or holidays themselves are skipped. A half day that would land on
 * an eve that is a day off (an observance present in `holidays`, or any full-day-off eve when
 * `evesAreFullDaysOff`) moves to the day before it
 * (e.g. Dec 25 on a Friday: Dec 24 is off, so Dec 23 is the half day).
 */
export function computeHalfDayHolidayNames(
  holidays: NationalHoliday[],
  workingDays: number[],
  halfDaysEnabled: boolean,
  rule: HalfDayRule = "before_all",
  evesAreFullDaysOff = false,
): Map<string, string> {
  if (!halfDaysEnabled || workingDays.length === 0 || rule === "manual") return new Map()

  const reds = holidays.filter(isRedDay)
  const eligible = rule === "before_select" ? reds.filter(isSelectHoliday) : reds
  const workingSet = new Set(workingDays)
  const holidayDates = new Set(holidays.map((h) => h.date))
  const midsummerEves = midsummerEveSet(holidays)
  // Observances in the data (Julafton, Nyårsafton, Midsommarafton) are days off too, whatever the setting.
  const observanceDates = new Set(holidays.filter((h) => !isRedDay(h)).map((h) => h.date))
  const result = new Map<string, string>()

  for (const holiday of eligible) {
    let date = halfDayDateForHoliday(holiday.date)
    if (date && (observanceDates.has(date) || (evesAreFullDaysOff && fullDayOffEveName(date, midsummerEves)))) {
      date = addDays(date, -1)
    }
    if (!date || holidayDates.has(date) || !workingSet.has(dayOfWeek(date)) || result.has(date)) continue
    result.set(date, holiday.name)
  }
  return result
}

/** Midsummer Eve (the Friday before Midsummer Day) for every Midsummer Day in `holidays`. */
export function midsummerEveSet(holidays: NationalHoliday[]): Set<string> {
  return new Set(holidays.filter((h) => isMidsummerDay(h.date)).map((h) => addDays(h.date, -1)))
}

/**
 * Name of the full-day-off eve on `date` (Dec 24, Dec 31, Midsummer Eve), or undefined.
 * Callers must only honour this when half days AND evesAreFullDaysOff are enabled.
 */
export function fullDayOffEveName(date: string, midsummerEves: Set<string>): string | undefined {
  const md = date.slice(5)
  if (md === "12-24") return "Julafton"
  if (md === "12-31") return "Nyårsafton"
  return midsummerEves.has(date) ? "Midsommarafton" : undefined
}
