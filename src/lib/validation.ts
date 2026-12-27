import { yearOf, type AnnualDays } from "@/lib/annual-days"
import type { Copy, Message } from "@/lib/copy/sv"
import { daysInMonth } from "@/lib/date-key"
import type { PoolType } from "@/lib/day-map"
import type { HalfDayRule } from "@/lib/holidays"
import { MAX_RANGE_DAYS } from "@/lib/pool-rules"
import { MAX_BATCHES, type BatchDraft, type SettingsInput } from "@/lib/settings-check"
import type { Leftover } from "@/lib/saved-days"
import type { Restore, VacationDay } from "@/lib/vacation-edit"

/** Typed result of a validator: a value, or a message safe to show the user, which the caller turns into their language. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: Message }
/** What a value is called in the message. */
type Field = keyof Copy["fields"]

const ok = <T,>(value: T): Parsed<T> => ({ ok: true, value })
const fail = (error: Message): Parsed<never> => ({ ok: false, error })
const invalid = (field: Field) => fail((c) => c.errors.invalid(c.fields[field]))

export const MIN_YEAR = 2000
export const MAX_YEAR = 2100
export const MAX_LABEL_LENGTH = 60

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A real calendar date "YYYY-MM-DD" with a year in 2000-2100. */
export function parseDate(value: unknown, field: Field = "date"): Parsed<string> {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return invalid(field)
  const [y, m, d] = value.split("-").map(Number)
  const roundTrip = new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)
  if (roundTrip !== value || y < MIN_YEAR || y > MAX_YEAR) return invalid(field)
  return ok(value)
}

export function parseUuid(value: unknown, field: Field = "row"): Parsed<string> {
  return typeof value === "string" && UUID.test(value) ? ok(value) : invalid(field)
}

/** A batch of saved or extra days: its row, or the year of one that has no row yet. */
function parseBatchId(value: unknown): Parsed<string> {
  return typeof value === "string" && /^year:\d{4}$/.test(value) ? ok(value) : parseUuid(value)
}

export function parseInteger(value: unknown, min: number, max: number, field: Field): Parsed<number> {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    return fail((c) => c.errors.wholeNumber(c.fields[field], min, max))
  }
  return ok(value)
}

/** A day count in whole or half days, within [min, max]. */
export function parseDayCount(value: unknown, min: number, max: number, field: Field): Parsed<number> {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (value * 2) % 1 !== 0) {
    return fail((c) => c.errors.halfNumber(c.fields[field], min, max))
  }
  return ok(value)
}

export function parseYear(value: unknown): Parsed<number> {
  return parseInteger(value, MIN_YEAR, MAX_YEAR, "year")
}

/** Trimmed label, at most 60 characters; null/undefined/blank become null. */
export function parseLabel(value: unknown): Parsed<string | null> {
  if (value === null || value === undefined) return ok(null)
  if (typeof value !== "string") return fail((c) => c.errors.name)
  const trimmed = value.trim()
  if (trimmed.length > MAX_LABEL_LENGTH) return fail((c) => c.errors.longName(MAX_LABEL_LENGTH))
  return ok(trimmed || null)
}

/** Optional date: null, undefined and "" become null. */
export function parseOptionalDate(value: unknown, field: Field): Parsed<string | null> {
  if (value === null || value === undefined || value === "") return ok(null)
  return parseDate(value, field)
}

export function parseBoolean(value: unknown, field: Field): Parsed<boolean> {
  return typeof value === "boolean" ? ok(value) : invalid(field)
}

export function parseOneOf<T extends string>(value: unknown, allowed: readonly T[], field: Field): Parsed<T> {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? ok(value as T) : invalid(field)
}

export const POOL_TYPES: readonly PoolType[] = ["normal", "stored", "extra"]
const invalidVacation = () => fail((c) => c.errors.vacation)

/** The days of one vacation, sorted by date. No date twice. */
export function parseVacationDays(value: unknown): Parsed<VacationDay[]> {
  if (!Array.isArray(value) || value.length > MAX_RANGE_DAYS) return invalidVacation()
  const days: VacationDay[] = []
  for (const item of value) {
    const date = parseDate(item?.date)
    if (!date.ok) return date
    const poolType = parseOneOf(item.poolType, POOL_TYPES, "type")
    if (!poolType.ok) return poolType
    const label = parseLabel(item.label)
    if (!label.ok) return label
    days.push({ date: date.value, poolType: poolType.value, label: label.value })
  }
  if (new Set(days.map((d) => d.date)).size !== days.length) return invalidVacation()
  return ok(days.sort((a, b) => a.date.localeCompare(b.date)))
}

/** Only sent when undoing, see `resolveVacationEdit`. */
export function parseRestore(value: unknown): Parsed<Restore[]> {
  if (value === undefined) return ok([])
  if (!Array.isArray(value) || value.length > MAX_RANGE_DAYS) return invalidVacation()
  const restore: Restore[] = []
  for (const item of value) {
    const date = parseDate(item?.date)
    if (!date.ok) return date
    const poolId = parseUuid(item.poolId)
    if (!poolId.ok) return poolId
    const level = parseInteger(item.level, 0, 10_000, "count")
    if (!level.ok) return level
    restore.push({ date: date.value, poolId: poolId.value, level: level.value })
  }
  return ok(restore)
}

export const HALF_DAY_RULES: readonly HalfDayRule[] = ["none", "before_all", "before_select"]
export const MAX_ANNUAL_DAYS = 366

/** A batch of saved or extra days. Half days are let through here: checkSettings only allows them unchanged. */
function parseBatch(input: Partial<Record<keyof BatchDraft, unknown>> | null | undefined): Parsed<BatchDraft> {
  const id = input?.id === null || input?.id === undefined ? ok(null) : parseBatchId(input.id)
  if (!id.ok) return id
  const poolType = parseOneOf(input?.poolType, ["stored", "extra"] as const, "type")
  if (!poolType.ok) return poolType
  const label = parseLabel(input?.label)
  if (!label.ok) return label
  const dayCount = parseDayCount(input?.dayCount, id.value === null ? 1 : 0, 1000, "count")
  if (!dayCount.ok) return dayCount
  const expiryDate = parseOptionalDate(input?.expiryDate, "date")
  if (!expiryDate.ok) return expiryDate
  return ok({ id: id.value, poolType: poolType.value, label: label.value, dayCount: dayCount.value, expiryDate: expiryDate.value, follows: input?.follows === true })
}

const invalidSettings = () => fail((c) => c.errors.settings)
const invalidBatches = () => fail((c) => c.errors.batches)

/** Everything settings and setup save. Feb 29 is a valid start (clamped to Feb 28 in non-leap years). */
export function parseSettingsInput(input: Partial<Record<keyof SettingsInput, unknown>> | null | undefined, todayKey: string): Parsed<SettingsInput> {
  if (!input || typeof input !== "object") return invalidSettings()
  const accrualMonth = parseInteger(input.accrualMonth, 1, 12, "month")
  if (!accrualMonth.ok) return accrualMonth
  const accrualDay = parseInteger(input.accrualDay, 1, daysInMonth(2000, accrualMonth.value), "day")
  if (!accrualDay.ok) return accrualDay

  // A dialog that was open over New Year still has the years from when it was opened.
  const year = yearOf(todayKey, { month: accrualMonth.value, day: accrualDay.value })
  if (!Array.isArray(input.annual) || input.annual.length < 2 || input.annual.length > 3) return invalidSettings()
  const annual: AnnualDays[] = []
  for (const item of input.annual) {
    const previous = annual.at(-1)?.fromYear
    const fromYear = parseInteger(item?.fromYear, previous ? previous + 1 : year - 2, previous ? previous + 1 : year + 1, "year")
    if (!fromYear.ok) return fromYear
    const days = parseInteger(item.days, 0, MAX_ANNUAL_DAYS, "annualDays")
    if (!days.ok) return days
    annual.push({ fromYear: fromYear.value, days: days.value })
  }

  const wd = input.workingDays
  if (!Array.isArray(wd) || wd.length === 0 || wd.length > 7 || !wd.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
    return fail((c) => c.errors.workdays)
  }
  const halfDayRule = parseOneOf(input.halfDayRule, HALF_DAY_RULES, "halfDayRule")
  if (!halfDayRule.ok) return halfDayRule
  const evesAreFullDaysOff = parseBoolean(input.evesAreFullDaysOff, "eves")
  if (!evesAreFullDaysOff.ok) return evesAreFullDaysOff
  const autoSave = parseBoolean(input.autoSave, "autoSave")
  if (!autoSave.ok) return autoSave
  const autoSaveLimit = input.autoSaveLimit === null ? ok(null) : parseInteger(input.autoSaveLimit, 0, MAX_ANNUAL_DAYS, "limit")
  if (!autoSaveLimit.ok) return autoSaveLimit

  if (!Array.isArray(input.batches) || input.batches.length > MAX_BATCHES) return invalidBatches()
  const batches: BatchDraft[] = []
  for (const item of input.batches) {
    const b = parseBatch(item)
    if (!b.ok) return b
    if (b.value.id !== null && batches.some((other) => other.id === b.value.id)) return invalidBatches()
    batches.push(b.value)
  }

  if (!Array.isArray(input.removed) || input.removed.length > MAX_BATCHES) return invalidBatches()
  const removed: string[] = []
  for (const item of input.removed) {
    const id = parseBatchId(item)
    if (!id.ok) return id
    if (batches.some((b) => b.id === id.value)) return invalidBatches()
    removed.push(id.value)
  }

  return ok({
    annual,
    accrualDay: accrualDay.value,
    accrualMonth: accrualMonth.value,
    workingDays: [...new Set(wd as number[])].sort((a, b) => a - b),
    halfDayRule: halfDayRule.value,
    evesAreFullDaysOff: evesAreFullDaysOff.value,
    autoSave: autoSave.value,
    autoSaveLimit: autoSaveLimit.value,
    batches,
    removed,
  })
}

/** How many days to save from a vacation year. `to` is null when undoing the first decision. */
export function parseLeftover(input: { year?: unknown; to?: unknown } | null | undefined): Parsed<{ year: number; to: Leftover | null }> {
  const year = parseYear(input?.year)
  if (!year.ok) return year
  if (input?.to === null) return ok({ year: year.value, to: null })
  const to = (input?.to ?? {}) as Partial<Record<keyof Leftover, unknown>>
  const days = parseInteger(to.days, 0, MAX_ANNUAL_DAYS, "count")
  if (!days.ok) return days
  const expiryDate = parseOptionalDate(to.expiryDate, "date")
  if (!expiryDate.ok) return expiryDate
  const follows = parseBoolean(to.follows, "choice")
  if (!follows.ok) return follows
  return ok({ year: year.value, to: { days: days.value, expiryDate: expiryDate.value, follows: follows.value } })
}
