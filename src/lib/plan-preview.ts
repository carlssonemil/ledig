import type { Copy } from "@/lib/copy/sv"
import { addDays, eachDay } from "@/lib/date-key"
import type { PlannedEntry } from "@/lib/day-calendar"
import { isFree, type DayMap, type PoolType } from "@/lib/day-map"
import { assignDays, balanceOn, PLAN_ORDER, type Accrual, type Balance, type PoolInfo } from "@/lib/pool-rules"

export type PlanInput = {
  from: string
  /** null while only the first day is picked. */
  to: string | null
  /** The kinds that may be used. */
  use: PoolType[]
  dayMap: DayMap
  pools: PoolInfo[]
  planned: PlannedEntry[]
  accrual: Accrual
}

export type PlanPreview = {
  /** The kind each new day will use. */
  picks: Record<string, PoolType>
  /** Days nothing can pay for. */
  missing: string[]
  /** New vacation days the range costs. */
  needed: number
  alreadyPlanned: number
  /** The unbroken stretch off, including free and already planned days around the range. */
  daysOff: number
  took: Balance
  /** What each kind could pay for on the first day, before this plan. */
  available: Balance
}

export function previewPlan({ from, to, use, dayMap, pools, planned, accrual }: PlanInput): PlanPreview {
  const end = to ?? from
  const range = eachDay(from, end)
  const alreadyPlanned = range.filter((d) => dayMap[d]?.plannedId).length
  const workdays = range.filter((d) => dayMap[d] && !dayMap[d].plannedId && !isFree(dayMap[d]))
  const poolTypes = PLAN_ORDER.filter((p) => use.includes(p))
  const { assignments, missing } = assignDays(workdays.map((date) => ({ date, poolTypes })), pools, planned, accrual)

  const isOff = (date: string) => !!dayMap[date] && (isFree(dayMap[date]) || !!dayMap[date].plannedId)
  let daysOff = range.length
  for (let d = addDays(from, -1); isOff(d); d = addDays(d, -1)) daysOff++
  for (let d = addDays(end, 1); isOff(d); d = addDays(d, 1)) daysOff++

  const took: Balance = { normal: 0, stored: 0, extra: 0 }
  for (const a of assignments) took[a.poolType]++
  return {
    picks: Object.fromEntries(assignments.map((a) => [a.date, a.poolType])),
    missing,
    needed: workdays.length,
    alreadyPlanned,
    daysOff,
    took,
    available: balanceOn(pools, planned, from, accrual),
  }
}

/**
 * What each kind can pay for. A range over two vacation years counts the one with the most days left. Before a day is
 * picked it's the days left on `start`, where the calendar opens.
 */
export function leftFor(range: { from: string; to: string | null } | null, start: string, pools: PoolInfo[], planned: PlannedEntry[], accrual: Accrual): Balance {
  const first = balanceOn(pools, planned, range?.from ?? start, accrual)
  const last = range?.to ? balanceOn(pools, planned, range.to, accrual) : first
  return {
    normal: Math.max(first.normal, last.normal),
    stored: Math.max(first.stored, last.stored),
    extra: Math.max(first.extra, last.extra),
  }
}

/** The line at the top of the planning dialog. */
export function planHeadline(copy: Copy, p: PlanPreview | null, input: PlanInput | null): { title: string; detail: string } {
  const say = copy.plan
  if (!p || !input) return { title: say.when, detail: say.pressDays }

  if (p.missing.length > 0) {
    const unused = PLAN_ORDER.filter((k) => !input.use.includes(k) && p.available[k] > 0)
    return { title: say.tooFew(p.needed, p.needed - p.missing.length), detail: say.shorter(unused) }
  }
  if (p.needed === 0) {
    const name = input.to === null || input.to === input.from ? input.dayMap[input.from]?.holidayName : undefined
    const why = p.alreadyPlanned > 0 ? say.alreadyPlanned : `${name ? `${copy.holiday(name)}, ${copy.longDate(input.from)}. ` : ""}${say.alreadyOff}`
    return { title: say.free, detail: why }
  }
  const extra = p.alreadyPlanned > 0 ? say.ofWhichPlanned(p.alreadyPlanned) : input.to === null ? say.pressLast : "."
  return { title: say.gives(p.needed, p.daysOff), detail: copy.dateSpan(input.from, input.to ?? input.from) + extra }
}
