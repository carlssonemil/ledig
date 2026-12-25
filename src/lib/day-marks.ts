import { isFree, type DayInfo, type DayMark } from "@/lib/day-map"

export type MarkAction = {
  label: string
  /** The mark to save; null removes the mark, back to what the settings say. */
  kind: DayMark | null
  /** What is said afterwards, after the date: "24 juni är en halvdag." */
  done: string
}

/** The one change of day type offered for an unplanned day. */
export function markAction(info: DayInfo): MarkAction {
  if (isFree(info)) return { label: "Gör till arbetsdag", kind: "work", done: "är en arbetsdag" }
  if (info.baseState === "half") return { label: "Inte halvdag", kind: info.ruleState === "default" ? null : "work", done: "är inte längre en halvdag" }
  if (isFree({ baseState: info.ruleState })) return { label: "Gör till ledig dag", kind: null, done: "är en ledig dag" }
  return { label: "Gör till halvdag", kind: info.ruleState === "half" ? null : "half", done: "är en halvdag" }
}
