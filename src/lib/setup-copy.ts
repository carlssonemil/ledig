import { DOW_FULL } from "@/lib/calendar-names"
import { WEEKDAYS } from "@/lib/planner-constants"
import { countDays, joinSwedish } from "@/lib/year-copy"

/** The headings in setup: they follow what the user picks. */
export const yearSentence = (thisYear: number, later: number) =>
  thisYear === later ? `Du får ${countDays(later)} om året.` : `Du får ${countDays(thisYear)} i år och sedan ${later} om året.`

export function workSentence(workingDays: number[]): string {
  const days = WEEKDAYS.filter((d) => workingDays.includes(d))
  if (days.length === 0) return "Vilka dagar jobbar du?"
  const names = days.map((d) => DOW_FULL[d].toLowerCase())
  const inARow = WEEKDAYS.indexOf(days[days.length - 1]) - WEEKDAYS.indexOf(days[0]) === days.length - 1
  return `Du jobbar ${days.length > 2 && inARow ? `${names[0]} till ${names.at(-1)}` : joinSwedish(names)}.`
}

export const totalSentence = (total: number) => `Du har ${countDays(total)} att ta ut.`
