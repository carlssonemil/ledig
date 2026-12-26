import { describe, expect, it } from "vitest"
import { halfDayColumns, settingsFromRow } from "./settings-row"

const row = {
  annual_days: "25.0", accrual_month: 4, accrual_day: 15, working_days: [1, 2, 3],
  half_days_enabled: true, half_day_rule_description: "before_select", eves_are_full_days_off: true, auto_save: true, auto_save_limit: 7,
}

describe("settingsFromRow", () => {
  it("maps a settings row", () => {
    expect(settingsFromRow(row)).toEqual({
      annualDays: 25, accrualMonth: 4, accrualDay: 15, workingDays: [1, 2, 3], halfDayRule: "before_select", evesAreFullDaysOff: true, autoSave: true, autoSaveLimit: 7,
    })
  })
  it("turned off, the old manual rule and unknown values mean no automatic half-days", () => {
    expect(settingsFromRow({ ...row, half_days_enabled: false }).halfDayRule).toBe("none")
    expect(settingsFromRow({ ...row, half_day_rule_description: "manual" }).halfDayRule).toBe("none")
    expect(settingsFromRow({ ...row, half_day_rule_description: null }).halfDayRule).toBe("before_all")
  })
  it("round-trips through the two columns", () => {
    for (const rule of ["none", "before_all", "before_select"] as const) {
      const [enabled, description] = halfDayColumns(rule)
      expect(settingsFromRow({ ...row, half_days_enabled: enabled, half_day_rule_description: description }).halfDayRule).toBe(rule)
    }
  })
})
