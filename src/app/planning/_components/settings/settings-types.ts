import type { HalfDayRule } from "@/lib/holidays"

export interface SettingsSnapshot {
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
}
