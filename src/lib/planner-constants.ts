import type { HalfDayRule } from "@/lib/holidays"

/**
 * Weekdays in display order (Monday first). `value` is the JS `Date#getDay()` number
 * (0 = Sunday) that is stored in `user_settings.working_days`.
 */
export const WEEKDAYS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 1, label: "Mån" },
  { value: 2, label: "Tis" },
  { value: 3, label: "Ons" },
  { value: 4, label: "Tor" },
  { value: 5, label: "Fre" },
  { value: 6, label: "Lör" },
  { value: 0, label: "Sön" },
]

/** Monday to Friday. */
export const DEFAULT_WORKING_DAYS: readonly number[] = [1, 2, 3, 4, 5]

export const HALF_DAY_RULE_OPTIONS: ReadonlyArray<{
  value: HalfDayRule
  label: string
  description: string
}> = [
  {
    value: "before_all",
    label: "Halvdag före varje röd dag",
    description:
      "Dagen före varje röd dag blir en halvdag. Gäller dagar före exempelvis långfredagen, Kristi himmelsfärdsdag och nationaldagen.",
  },
  {
    value: "before_select",
    label: "Halvdag före utvalda röda dagar",
    description:
      "Julafton, nyårsafton och midsommarafton är halvdagar. Skärtorsdagen och valborgsmässoafton är också halvdagar när de infaller på en fredag.",
  },
  {
    value: "manual",
    label: "Ingen automatisk regel",
    description:
      "Halvdagar markeras manuellt per dag. Använd det här om ditt avtal är oregelbundet eller om du vill ha full kontroll.",
  },
]

/**
 * Month/day of an accrual-year start as an ISO date for the date picker. The year is fixed to 2000
 * (a leap year) so that 29 February stays selectable; the server clamps it to 28 February in
 * non-leap years.
 */
export function accrualToIso(day: number, month: number): string {
  return `2000-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

/** Inverse of {@link accrualToIso}. */
export function isoToAccrual(iso: string): { day: number; month: number } {
  const [, month, day] = iso.split("-")
  return { day: Number(day), month: Number(month) }
}
