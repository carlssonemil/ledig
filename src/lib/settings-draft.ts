import { annualRows, yearOf } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import { daysInMonth } from "@/lib/date-key"
import { inclusiveDayCount, windowOf, type Accrual, type PoolInfo } from "@/lib/pool-rules"
import type { SettingsInput } from "@/lib/settings-check"
import type { Settings } from "@/lib/settings-row"

/** Three months: this long into a vacation year, the days of the previous one can still be corrected. */
const PREVIOUS_YEAR_DAYS = 90

function showsPrevious(planned: readonly PlannedEntry[], accrual: Accrual, todayKey: string): boolean {
  const before = yearOf(todayKey, accrual) - 1
  return (
    inclusiveDayCount(windowOf(todayKey, accrual).start, todayKey) <= PREVIOUS_YEAR_DAYS &&
    planned.some((p) => p.poolType === "normal" && yearOf(p.date, accrual) === before)
  )
}

/** What the settings dialog starts from. */
export function draftFrom({ annualDays, ...settings }: Settings, pools: PoolInfo[], planned: readonly PlannedEntry[], todayKey: string): SettingsInput {
  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const annual = pools.find((p) => p.poolType === "normal")?.annual ?? []
  return {
    ...settings,
    annual: annualRows(annualDays, annual, yearOf(todayKey, accrual), showsPrevious(planned, accrual, todayKey)),
    removed: [],
    batches: pools.flatMap((p) =>
      p.poolType === "normal"
        ? []
        : [{ id: p.id, poolType: p.poolType, label: p.label, dayCount: p.total, expiryDate: p.expiryDate }],
    ),
  }
}

/** Days a month can have in any year: 29 February can be picked. */
export const daysInAnyYear = (month: number) => daysInMonth(2000, month)

/**
 * Changes when the vacation year starts. The day follows along when the new month is shorter. Today can end up in
 * another vacation year: the numbers of days stay with the current one and the next.
 */
export function changeStart(draft: SettingsInput, change: { day?: number; month?: number }, todayKey: string): SettingsInput {
  const accrualMonth = change.month ?? draft.accrualMonth
  const accrualDay = Math.min(change.day ?? draft.accrualDay, daysInAnyYear(accrualMonth))
  const moved = yearOf(todayKey, { month: accrualMonth, day: accrualDay }) - yearOf(todayKey, { month: draft.accrualMonth, day: draft.accrualDay })
  return { ...draft, accrualMonth, accrualDay, annual: draft.annual.map((r) => ({ ...r, fromYear: r.fromYear + moved })) }
}
