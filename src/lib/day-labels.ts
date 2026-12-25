import { DOW_FULL } from "@/lib/calendar-names"
import { dayOfWeek } from "@/lib/date-key"
import type { DayInfo, PoolType } from "@/lib/day-map"
import { KIND_WORDS, longDate } from "@/lib/year-copy"

/** How a day is drawn. Each look has a `day--…` class in globals.css. */
export type DayLook = "work" | "weekend" | "off" | "half" | PoolType

export function dayLook(info: DayInfo | undefined): DayLook {
  if (!info || info.state === "default") return "work"
  return info.state === "holiday" ? "off" : info.state
}

/** What there is to say about a day, most important first: ["torsdag 24 juni", "extra semesterdag", "Midsommar"]. */
export function dayLines(date: string, info: DayInfo | undefined): string[] {
  const lines = [`${DOW_FULL[dayOfWeek(date)].toLowerCase()} ${longDate(date)}`]
  if (!info) return lines
  if (info.holidayName) lines.push(info.holidayName)
  if (info.mark === "work" && info.ruleState !== "half" && info.ruleState !== "default") lines.push("arbetsdag")
  if (info.baseState === "half") lines.push("halvdag")
  if (info.plannedPoolType) lines.push(`${KIND_WORDS[info.plannedPoolType].one} semesterdag`)
  if (info.plannedLabel) lines.push(info.plannedLabel)
  return lines
}

/** The spoken name of a day cell. */
export const dayLabel = (date: string, info: DayInfo | undefined, todayKey: string): string =>
  [...dayLines(date, info), ...(date === todayKey ? ["idag"] : [])].join(", ")

export type DayFlags = { today: boolean; past: boolean; dimmed: boolean }

export function dayClassName(look: DayLook, flags: DayFlags): string {
  const classes = ["day", `day--${look}`]
  if (flags.today) classes.push("day--today")
  if (flags.past) classes.push("day--past")
  if (flags.dimmed) classes.push("day--dimmed")
  return classes.join(" ")
}
