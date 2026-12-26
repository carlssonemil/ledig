import type { DaySettings } from "@/lib/day-calendar"
import type { HalfDayRule } from "@/lib/holidays"

/** Saving leftover days on its own. Without a limit, days over 20 per year are saved, as the law allows. */
export type SaveRules = { autoSave: boolean; autoSaveLimit: number | null }
export type Settings = DaySettings & SaveRules & { annualDays: number; accrualMonth: number; accrualDay: number }

/** Columns every reader of `user_settings` needs for settingsFromRow. */
export const SETTINGS_COLUMNS =
  "annual_days, accrual_month, accrual_day, working_days, half_days_enabled, half_day_rule_description, eves_are_full_days_off, auto_save, auto_save_limit"

/** The half-day rule is stored in two columns: an on/off flag and the rule's name. */
export function halfDayColumns(rule: HalfDayRule): [enabled: boolean, description: string | null] {
  return rule === "none" ? [false, null] : [true, rule]
}

function halfDayRule(enabled: unknown, description: unknown): HalfDayRule {
  if (!enabled) return "none"
  if (description === null || description === undefined || description === "before_all") return "before_all"
  // "manual" (removed 2026-12) and anything unknown: no automatic half-days.
  return description === "before_select" ? "before_select" : "none"
}

/** One mapping from a `user_settings` row, used by every page and action. */
export function settingsFromRow(row: Record<string, unknown>): Settings {
  return {
    annualDays: Number(row.annual_days),
    accrualMonth: row.accrual_month as number,
    accrualDay: row.accrual_day as number,
    workingDays: row.working_days as number[],
    halfDayRule: halfDayRule(row.half_days_enabled, row.half_day_rule_description),
    evesAreFullDaysOff: row.eves_are_full_days_off as boolean,
    autoSave: row.auto_save as boolean,
    autoSaveLimit: row.auto_save_limit as number | null,
  }
}
