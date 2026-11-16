import { daysInMonth } from "@/lib/date-key"
import type { HalfDayRule } from "@/lib/holidays"

/** Typed result of a validator: a value, or a Swedish error message safe to show the user. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const ok = <T,>(value: T): Parsed<T> => ({ ok: true, value })
const fail = (error: string): Parsed<never> => ({ ok: false, error })

export const MIN_YEAR = 2000
export const MAX_YEAR = 2100
export const MAX_LABEL_LENGTH = 60

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A real calendar date "YYYY-MM-DD" with a year in 2000-2100. */
export function parseDate(value: unknown, name = "Datumet"): Parsed<string> {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return fail(`${name} är ogiltigt.`)
  const [y, m, d] = value.split("-").map(Number)
  const roundTrip = new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)
  if (roundTrip !== value || y < MIN_YEAR || y > MAX_YEAR) return fail(`${name} är ogiltigt.`)
  return ok(value)
}

export function parseUuid(value: unknown, name = "Id:t"): Parsed<string> {
  return typeof value === "string" && UUID.test(value) ? ok(value) : fail(`${name} är ogiltigt.`)
}

export function parseInteger(value: unknown, min: number, max: number, name: string): Parsed<number> {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    return fail(`${name} måste vara ett heltal mellan ${min} och ${max}.`)
  }
  return ok(value)
}

/** A day count in whole or half days, within [min, max]. */
export function parseDayCount(value: unknown, min: number, max: number, name: string): Parsed<number> {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (value * 2) % 1 !== 0) {
    return fail(`${name} måste vara hela eller halva dagar mellan ${min} och ${max}.`)
  }
  return ok(value)
}

export function parseYear(value: unknown): Parsed<number> {
  return parseInteger(value, MIN_YEAR, MAX_YEAR, "Året")
}

/** Trimmed label, at most 60 characters; null/undefined/blank become null. */
export function parseLabel(value: unknown): Parsed<string | null> {
  if (value === null || value === undefined) return ok(null)
  if (typeof value !== "string") return fail("Etiketten är ogiltig.")
  const trimmed = value.trim()
  if (trimmed.length > MAX_LABEL_LENGTH) return fail(`Etiketten får vara högst ${MAX_LABEL_LENGTH} tecken.`)
  return ok(trimmed || null)
}

/** Optional date: null, undefined and "" become null. */
export function parseOptionalDate(value: unknown, name: string): Parsed<string | null> {
  if (value === null || value === undefined || value === "") return ok(null)
  return parseDate(value, name)
}

export function parseBoolean(value: unknown, name: string): Parsed<boolean> {
  return typeof value === "boolean" ? ok(value) : fail(`${name} är ogiltigt.`)
}

export function parseOneOf<T extends string>(value: unknown, allowed: readonly T[], name: string): Parsed<T> {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? ok(value as T)
    : fail(`${name} är ogiltigt.`)
}

export const POOL_TYPES = ["normal", "stored", "extra"] as const
export const HALF_DAY_RULES: readonly HalfDayRule[] = ["before_all", "before_select", "manual"]

export type SettingsFields = {
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDaysEnabled: boolean
  /** null when half days are disabled (stored as NULL). */
  halfDayRule: HalfDayRule | null
  evesAreFullDaysOff: boolean
}

/** The settings shared by onboarding and the settings modal. Feb 29 is a valid accrual start (clamped to Feb 28 in non-leap years). */
export function parseSettingsFields(input: Record<keyof SettingsFields, unknown>): Parsed<SettingsFields> {
  const annualDays = parseInteger(input.annualDays, 0, 366, "Antal semesterdagar")
  if (!annualDays.ok) return annualDays
  const accrualMonth = parseInteger(input.accrualMonth, 1, 12, "Månaden")
  if (!accrualMonth.ok) return accrualMonth
  const accrualDay = parseInteger(input.accrualDay, 1, daysInMonth(2000, accrualMonth.value), "Dagen")
  if (!accrualDay.ok) return accrualDay

  const wd = input.workingDays
  if (!Array.isArray(wd) || wd.length === 0 || wd.length > 7 || !wd.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
    return fail("Välj minst en arbetsdag.")
  }
  const workingDays = [...new Set(wd as number[])].sort((a, b) => a - b)

  const halfDaysEnabled = parseBoolean(input.halfDaysEnabled, "Halvdagsinställningen")
  if (!halfDaysEnabled.ok) return halfDaysEnabled
  const evesAreFullDaysOff = parseBoolean(input.evesAreFullDaysOff, "Inställningen för lediga aftnar")
  if (!evesAreFullDaysOff.ok) return evesAreFullDaysOff

  let halfDayRule: HalfDayRule | null = null
  if (halfDaysEnabled.value) {
    const rule = parseOneOf(input.halfDayRule, HALF_DAY_RULES, "Halvdagsregeln")
    if (!rule.ok) return rule
    halfDayRule = rule.value
  }

  return ok({
    annualDays: annualDays.value,
    accrualDay: accrualDay.value,
    accrualMonth: accrualMonth.value,
    workingDays,
    halfDaysEnabled: halfDaysEnabled.value,
    halfDayRule,
    evesAreFullDaysOff: evesAreFullDaysOff.value,
  })
}

export type ParsedBatch = { label: string | null; count: number; expiryDate: string | null }

/** A new stored/extra batch. Extra batches need a label; both need a positive count. */
export function parseBatch(input: { label?: unknown; count?: unknown; expiryDate?: unknown }, kind: "stored" | "extra"): Parsed<ParsedBatch> {
  const label = parseLabel(input.label)
  if (!label.ok) return label
  if (kind === "extra" && !label.value) return fail("Extra dagar behöver en etikett.")
  const count = parseDayCount(input.count, 0.5, 1000, "Antal dagar")
  if (!count.ok) return count
  const expiryDate = parseOptionalDate(input.expiryDate, "Utgångsdatumet")
  if (!expiryDate.ok) return expiryDate
  return ok({ label: label.value, count: count.value, expiryDate: expiryDate.value })
}
