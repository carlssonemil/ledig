import type { PoolEntry } from "@/actions/settings"
import type { HalfDayRule } from "@/lib/holidays"
import { isoToAccrual } from "@/lib/planner-constants"
import { validatePoolsDraft, type PoolsDraft } from "./pool-draft"
import type { SettingsSnapshot } from "./settings-types"

export type SettingsTab = "year" | "rules" | "pools"

/** Nav order. It is also the order problems are reported in. */
export const SETTINGS_TABS: ReadonlyArray<{ id: SettingsTab; label: string }> = [
  { id: "year", label: "Semesterår" },
  { id: "rules", label: "Regler" },
  { id: "pools", label: "Sparade & extra" },
]

export type SettingsProblem = { tab: SettingsTab; message: string }

/** The first problem a save would hit, with the tab that owns it. The server's own errors carry no field, so they are not mapped here. */
export function validateSettingsDraft(v: { accrualDate: string | null; workingDays: number[]; draft: PoolsDraft }): SettingsProblem | null {
  if (!v.accrualDate) return { tab: "year", message: "Välj ett startdatum för semesteråret." }
  if (v.workingDays.length === 0) return { tab: "rules", message: "Välj minst en arbetsdag." }
  const poolProblem = validatePoolsDraft(v.draft)
  return poolProblem ? { tab: "pools", message: poolProblem } : null
}

export type SettingsValues = {
  annualDays: number
  accrualDate: string | null
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
  draft: PoolsDraft
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x))
const normLabel = (label: string | null) => label?.trim() || null

/** True when the form differs from what is saved. An edit set back by hand counts as clean. */
export function isDirty(current: SettingsValues, snapshot: SettingsSnapshot, pools: PoolEntry[]): boolean {
  if (current.annualDays !== snapshot.annualDays) return true
  // The date picker hands back the current year; only day and month are saved.
  if (!current.accrualDate) return true
  const { day, month } = isoToAccrual(current.accrualDate)
  if (day !== snapshot.accrualDay || month !== snapshot.accrualMonth) return true
  if (!sameSet(current.workingDays, snapshot.workingDays)) return true
  if (current.halfDaysEnabled !== snapshot.halfDaysEnabled) return true
  if (current.halfDayRule !== snapshot.halfDayRule) return true
  if (current.evesAreFullDaysOff !== snapshot.evesAreFullDaysOff) return true

  const { draft } = current
  if (draft.deletedIds.length > 0 || draft.newBatches.length > 0) return true
  return draft.pools.some((p) => {
    const original = pools.find((o) => o.id === p.id)
    return (
      !original ||
      p.dayCount !== original.dayCount ||
      p.expiryDate !== original.expiryDate ||
      normLabel(p.label) !== normLabel(original.label)
    )
  })
}

/** Keyboard model of the vertical tab list: arrows step and wrap, Home/End jump. */
export function nextTab(current: SettingsTab, key: string): SettingsTab {
  const i = SETTINGS_TABS.findIndex((t) => t.id === current)
  const n = SETTINGS_TABS.length
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return SETTINGS_TABS[(i + 1) % n].id
    case "ArrowUp":
    case "ArrowLeft":
      return SETTINGS_TABS[(i - 1 + n) % n].id
    case "Home":
      return SETTINGS_TABS[0].id
    case "End":
      return SETTINGS_TABS[n - 1].id
    default:
      return current
  }
}
