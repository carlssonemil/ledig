import type { Copy } from "@/lib/copy/sv"
import { dayOfWeek } from "@/lib/date-key"
import type { DayInfo, PoolType } from "@/lib/day-map"

/** How a day is drawn. Each look has a `day--…` class in globals.css. */
export type DayLook = "work" | "weekend" | "off" | "half" | PoolType

export function dayLook(info: DayInfo | undefined): DayLook {
  if (!info || info.state === "default") return "work"
  return info.state === "holiday" ? "off" : info.state
}

/** What there is to say about a day, most important first: ["torsdag 24 juni", "extra semesterdag", "Midsommar"]. */
export function dayLines(copy: Copy, date: string, info: DayInfo | undefined): string[] {
  const lines = [`${copy.weekdays[dayOfWeek(date)]} ${copy.longDate(date)}`]
  if (!info) return lines
  if (info.holidayName) lines.push(copy.holiday(info.holidayName))
  if (info.mark === "work" && info.ruleState !== "half" && info.ruleState !== "default") lines.push(copy.day.workday)
  if (info.baseState === "half") lines.push(copy.day.halfDay)
  if (info.plannedPoolType) lines.push(copy.day.vacation(info.plannedPoolType))
  if (info.plannedLabel) lines.push(info.plannedLabel)
  return lines
}

/** The spoken name of a day cell. */
export const dayLabel = (copy: Copy, date: string, info: DayInfo | undefined, todayKey: string): string =>
  [...dayLines(copy, date, info), ...(date === todayKey ? [copy.day.today] : [])].join(", ")

/** "M" for Monday. */
export const weekdayInitial = (copy: Copy, day: number): string => copy.weekdays[day][0].toUpperCase()

export type DayFlags = { today: boolean; past: boolean }

export function dayClassName(look: DayLook, flags: DayFlags): string {
  const classes = ["day", `day--${look}`]
  if (flags.today) classes.push("day--today")
  if (flags.past) classes.push("day--past")
  return classes.join(" ")
}
