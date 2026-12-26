import { annualRows, daysInYear, yearOf } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import { daysInMonth } from "@/lib/date-key"
import { inclusiveDayCount, windowOf, type Accrual, type PoolInfo } from "@/lib/pool-rules"
import { withYearBatches } from "@/lib/saved-days"
import { withDraftYears, type CurrentSettings, type SettingsInput } from "@/lib/settings-check"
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
      // 0 days from a year only remembers that nothing is to be saved from it.
      p.poolType === "normal" || (p.savedFrom && p.total === 0)
        ? []
        : [{ id: p.id, poolType: p.poolType, label: p.label, dayCount: p.total, expiryDate: p.expiryDate, follows: p.followsYear === true }],
    ),
  }
}

/** Days a month can have in any year: 29 February can be picked. */
export const daysInAnyYear = (month: number) => daysInMonth(2000, month)

/**
 * Changes when the vacation year starts. The day follows along when the new month is shorter, and other vacation years
 * may be shown. Saved numbers belong to their own year, so that moving the start never changes an earlier one. In setup
 * nothing is saved yet, and the numbers stay with this vacation year and the next.
 */
export function changeStart(draft: SettingsInput, change: { day?: number; month?: number }, todayKey: string, current: CurrentSettings): SettingsInput {
  const accrualMonth = change.month ?? draft.accrualMonth
  const accrualDay = Math.min(change.day ?? draft.accrualDay, daysInAnyYear(accrualMonth))
  const accrual = { month: accrualMonth, day: accrualDay }
  const year = yearOf(todayKey, accrual)
  const normal = current.pools.find((p) => p.poolType === "normal")
  if (!normal) {
    const moved = year - yearOf(todayKey, { month: draft.accrualMonth, day: draft.accrualDay })
    return { ...draft, accrualMonth, accrualDay, annual: draft.annual.map((r) => ({ ...r, fromYear: r.fromYear + moved })) }
  }

  const saved = (y: number) => daysInYear(normal.total, normal.annual ?? [], y)
  const last = draft.annual[draft.annual.length - 1]
  const annual = annualRows(0, [], year, showsPrevious(current.planned, accrual, todayKey)).map(({ fromYear }) => {
    const shown = draft.annual.find((r) => r.fromYear === fromYear)
    // The last number also covers later years, if it was changed.
    const covered = fromYear > last.fromYear && last.days !== saved(last.fromYear)
    return { fromYear, days: shown?.days ?? (covered ? last.days : saved(fromYear)) }
  })
  return { ...draft, accrualMonth, accrualDay, annual }
}

/** The days a batch that follows its year gets with the draft. One from a year that has ended goes by the saved settings. */
export function followingDays(draft: SettingsInput, pool: PoolInfo, { pools, planned, settings }: CurrentSettings, todayKey: string): number {
  const ended = pool.accrualDate <= todayKey
  const next = withYearBatches(withDraftYears(pools, draft.annual), { planned, settings: (ended && settings) || draft, todayKey })
  return next.find((p) => p.savedFrom === pool.savedFrom)?.total ?? 0
}
