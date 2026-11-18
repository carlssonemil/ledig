import type { DayInfo, PoolType } from "@/lib/day-map"
import { DOW_SHORT, monthNameLower } from "@/lib/calendar-names"
import type { TipCardProps } from "@/components/tip-card"
import { POOL_LABELS } from "@/lib/planning-utils"

export type CellVisual =
  | { kind: "weekend" }
  | { kind: "empty" }
  | { kind: "holiday" }
  | { kind: "filled"; pool: PoolType }
  | { kind: "split"; pool: PoolType }

export function cellVisual(info: DayInfo | undefined): CellVisual {
  if (!info) return { kind: "empty" }
  if (info.state === "weekend") return { kind: "weekend" }
  if (info.plannedPoolType && info.plannedIsHalfDay) return { kind: "split", pool: info.plannedPoolType }
  if (info.state === "half") return { kind: "split", pool: info.plannedPoolType ?? "normal" }
  if (info.state === "normal" || info.state === "stored" || info.state === "extra") {
    return { kind: "filled", pool: info.plannedPoolType ?? info.state }
  }
  if (info.state === "holiday") return { kind: "holiday" }
  return { kind: "empty" }
}

/** Tooltip / accessible-name lines for a day, e.g. ["tis 17 november", "Normal", "Höstlov"]. */
export function dayTooltipLines(date: string, info: DayInfo | undefined): string[] {
  const d = new Date(date + "T00:00:00")
  const lines = [`${DOW_SHORT[d.getDay()]} ${d.getDate()} ${monthNameLower(d.getMonth())}`]
  if (info?.holidayName) lines.push(info.holidayName)
  else if (info?.halfDayHolidayName) lines.push(`Halvdag • ${info.halfDayHolidayName}`)
  if (info?.plannedPoolType) {
    const poolName = POOL_LABELS[info.plannedPoolType]
    lines.push(info.plannedIsHalfDay ? `${poolName} · halv dag` : poolName)
  }
  if (info?.plannedLabel) lines.push(info.plannedLabel)
  return lines
}

/** The same facts as dayTooltipLines, structured for the tooltip card. */
export function dayTooltipCard(date: string, info: DayInfo | undefined): TipCardProps {
  const [first] = dayTooltipLines(date, undefined)
  const pool = info?.plannedPoolType
  return {
    title: first.charAt(0).toUpperCase() + first.slice(1),
    subtitle: info?.holidayName ?? (info?.halfDayHolidayName ? `Halvdag • ${info.halfDayHolidayName}` : undefined),
    pool: pool ? { type: pool, name: POOL_LABELS[pool], note: info.plannedIsHalfDay ? "halv dag" : undefined } : undefined,
    footer: info?.plannedLabel || undefined,
  }
}

export type CellFlags = { today: boolean; selected?: boolean; past: boolean }

export function cellClassName(base: "mini-cell", visual: CellVisual, flags: CellFlags): string {
  const classes = [base, `${base}--${visual.kind}`]
  if (flags.today) classes.push(`${base}--today`)
  if (flags.selected) classes.push(`${base}--selected`)
  if (flags.past && !flags.today) classes.push(`${base}--past`)
  return classes.join(" ")
}

/** Filled and split cells read their colour from --pool. */
export function cellStyle(visual: CellVisual): Record<string, string> | undefined {
  return visual.kind === "filled" || visual.kind === "split" ? { "--pool": `var(--cell-${visual.pool})` } : undefined
}
