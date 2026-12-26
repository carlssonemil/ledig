import { addDays, eachDay } from "@/lib/date-key"
import type { PlannedEntry } from "@/lib/day-calendar"
import { isFree, type DayMap, type PoolType } from "@/lib/day-map"
import { assignDays, balanceOn, PLAN_ORDER, type Accrual, type Balance, type PoolInfo } from "@/lib/pool-rules"
import { countDays, dateSpan, joinSwedish, KIND_WORDS, longDate } from "@/lib/year-copy"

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

/** "4 semesterdagar" */
export const vacationDays = (n: number) => `${n} ${n === 1 ? "semesterdag" : "semesterdagar"}`

/** The line at the top of the planning dialog. */
export function planHeadline(p: PlanPreview | null, input: PlanInput | null): { title: string; detail: string } {
  if (!p || !input) return { title: "När vill du vara ledig?", detail: "Tryck på första och sista dagen." }

  if (p.missing.length > 0) {
    const payable = p.needed - p.missing.length
    const unused = PLAN_ORDER.filter((k) => !input.use.includes(k) && p.available[k] > 0).map((k) => KIND_WORDS[k].many)
    return {
      title: `${vacationDays(p.needed)} behövs, men du har ${payable || "inga kvar"}.`,
      detail: `Välj en kortare period${unused.length ? ` eller ta med ${joinSwedish(unused)} dagar` : ""}.`,
    }
  }
  if (p.needed === 0) {
    const name = input.to === null || input.to === input.from ? input.dayMap[input.from]?.holidayName : undefined
    const why = p.alreadyPlanned > 0 ? "De här dagarna är redan planerade." : `${name ? `${name}, ${longDate(input.from)}. ` : ""}Du är redan ledig då.`
    return { title: "Kostar ingen semester.", detail: why }
  }
  const extra = p.alreadyPlanned > 0 ? `, ${p.alreadyPlanned} redan ${p.alreadyPlanned === 1 ? "planerad" : "planerade"}.` : input.to === null ? ". Tryck på sista dagen om du vill ha fler." : "."
  return { title: `${vacationDays(p.needed)} ger ${countDays(p.daysOff)} ledigt.`, detail: dateSpan(input.from, input.to ?? input.from) + extra }
}
