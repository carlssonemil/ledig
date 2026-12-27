import type { MarkKey } from "@/lib/copy/sv"
import { isFree, type DayInfo, type DayMark } from "@/lib/day-map"

export type MarkAction = {
  /** What the day becomes. The words are in `copy.marks`. */
  to: MarkKey
  /** The mark to save; null removes the mark, back to what the settings say. */
  kind: DayMark | null
}

/** The one change of day type offered for an unplanned day. */
export function markAction(info: DayInfo): MarkAction {
  if (isFree(info)) return { to: "work", kind: "work" }
  if (info.baseState === "half") return { to: "notHalf", kind: info.ruleState === "default" ? null : "work" }
  if (isFree({ baseState: info.ruleState })) return { to: "free", kind: null }
  return { to: "half", kind: info.ruleState === "half" ? null : "half" }
}
