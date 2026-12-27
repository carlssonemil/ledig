import type { Copy } from "@/lib/copy/sv"
import { WEEKDAYS } from "@/lib/planner-constants"

/** The heading about working days in setup: it follows what the user picks. */
export function workSentence(copy: Copy, workingDays: number[]): string {
  const days = WEEKDAYS.filter((d) => workingDays.includes(d))
  if (days.length === 0) return copy.setup.whichDays
  const inARow = WEEKDAYS.indexOf(days[days.length - 1]) - WEEKDAYS.indexOf(days[0]) === days.length - 1
  return copy.setup.workSentence(days.map((d) => copy.weekdays[d]), days.length > 2 && inARow)
}
