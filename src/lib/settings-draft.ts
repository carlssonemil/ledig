import { daysInMonth } from "@/lib/date-key"
import type { PoolInfo } from "@/lib/pool-rules"
import type { SettingsInput } from "@/lib/settings-check"
import type { Settings } from "@/lib/settings-row"

/** What the settings dialog starts from. */
export function draftFrom(settings: Settings, pools: PoolInfo[]): SettingsInput {
  return {
    ...settings,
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

/** Changes when the vacation year starts. The day follows along when the new month is shorter. */
export function changeStart(draft: SettingsInput, change: { day?: number; month?: number }): SettingsInput {
  const accrualMonth = change.month ?? draft.accrualMonth
  const accrualDay = Math.min(change.day ?? draft.accrualDay, daysInAnyYear(accrualMonth))
  return { ...draft, accrualMonth, accrualDay }
}
