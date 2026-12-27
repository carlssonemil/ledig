import { addDays } from "@/lib/date-key"
import type { PlannedEntry } from "@/lib/day-calendar"
import { isFree, type DayMap, type PoolType } from "@/lib/day-map"
import { onlyFreeDaysBetween } from "@/lib/planning-view"
import { assignDays, createLedger, type Accrual, type PoolInfo, type Usage } from "@/lib/pool-rules"

export type VacationDay = { date: string; poolType: PoolType; label: string | null }

/** Where a day was before a change: its batch, and how many days were taken from what pays for it at the time. */
export type Restore = { date: string; poolId: string; level: number }

export type EditResult =
  | { ok: true; remove: string[]; write: Array<{ date: string; poolId: string; label: string | null }>; restore: Restore[] }
  | { ok: false; reason: "changed" | "short"; error: string }

const CHANGED: EditResult = {
  ok: false,
  reason: "changed",
  error: "Ledigheten har ändrats sedan du öppnade den. Stäng och öppna den igen.",
}

/**
 * Turns "it looked like `expected`, make it `next`" into rows to delete and write, or says why not. The server
 * saves with it and the edit dialog uses it to know which steps are possible.
 * Days whose kind doesn't change keep their batch and are never checked again, so an old vacation can always be renamed.
 * `restore` is what the change being undone returned: a day gets its old place back even if the batch has expired or
 * was already overdrawn, as long as nothing else has been taken from it since.
 */
export function resolveVacationEdit(input: {
  planned: readonly PlannedEntry[]
  expected: readonly VacationDay[]
  next: readonly VacationDay[]
  pools: PoolInfo[]
  accrual: Accrual
  restore?: readonly Restore[]
}): EditResult {
  const { planned, expected, next, pools, accrual, restore = [] } = input
  const plannedOn = new Map(planned.map((p) => [p.date, p]))
  const expectedDates = new Set(expected.map((d) => d.date))
  const nextDates = new Set(next.map((d) => d.date))

  for (const e of expected) {
    const p = plannedOn.get(e.date)
    if (!p || p.poolType !== e.poolType || p.label !== e.label) return CHANGED
  }
  if (next.some((d) => !expectedDates.has(d.date) && plannedOn.has(d.date))) return CHANGED

  // Checked above: a planned day on one of the wanted dates belongs to this vacation.
  const keeps = (d: VacationDay) => plannedOn.get(d.date)?.poolType === d.poolType
  const kept = new Map(next.filter(keeps).map((d) => [d.date, plannedOn.get(d.date)!.poolId]))
  const usage = planned.filter((p) => !expectedDates.has(p.date) || kept.has(p.date))

  const back: Usage[] = []
  const ledger = createLedger(pools, usage, accrual)
  for (const d of next) {
    const was = kept.has(d.date) ? undefined : restore.find((r) => r.date === d.date)
    const pool = was && pools.find((p) => p.id === was.poolId && p.poolType === d.poolType)
    if (pool && ledger.taken(pool, d.date) < was.level) {
      back.push({ date: d.date, poolId: pool.id })
      ledger.charge(pool.id, d.date)
    }
  }
  const placed = new Map([...kept, ...back.map((b): [string, string] => [b.date, b.poolId])])
  const { assignments, missing } = assignDays(
    next.filter((d) => !placed.has(d.date)).map((d) => ({ date: d.date, poolTypes: [d.poolType] })),
    pools,
    [...usage, ...back],
    accrual,
  )
  if (missing.length > 0) return { ok: false, reason: "short", error: "Dagarna räcker inte." }

  const poolFor = new Map([...placed, ...assignments.map((a): [string, string] => [a.date, a.poolId])])
  const before = createLedger(pools, planned, accrual)
  return {
    ok: true,
    remove: expected.filter((d) => !nextDates.has(d.date)).map((d) => d.date),
    write: next.map((d) => ({ date: d.date, poolId: poolFor.get(d.date)!, label: d.label })),
    restore: expected.map(({ date }) => {
      const { poolId } = plannedOn.get(date)!
      const pool = pools.find((p) => p.id === poolId)
      return { date, poolId, level: pool ? before.taken(pool, date) : 0 }
    }),
  }
}

/* ------------------------------------------------------------------------------- steps in the edit dialog */

export type EditContext = {
  /** The vacation as it was when the dialog opened. */
  original: VacationDay[]
  dayMap: DayMap
  pools: PoolInfo[]
  planned: PlannedEntry[]
  accrual: Accrual
}

const KIND_CYCLE: readonly PoolType[] = ["normal", "stored", "extra"]

const possible = (next: VacationDay[], ctx: EditContext) => resolveVacationEdit({ ...ctx, expected: ctx.original, next }).ok

/** The next day outwards that would cost a vacation day: null at another vacation or the edge of the loaded months. */
function nextWorkday(from: string, step: 1 | -1, ctx: EditContext): string | null {
  const own = new Set(ctx.original.map((d) => d.date))
  for (let date = addDays(from, step); ; date = addDays(date, step)) {
    const info = ctx.dayMap[date]
    if (!info) return null
    if (own.has(date)) return date
    if (info.plannedId) return null
    if (!isFree(info)) return date
  }
}

/** True when the first day after `from` that isn't free belongs to another vacation: the two would become one. */
function touchesNeighbour(from: string, step: 1 | -1, ctx: EditContext): boolean {
  const own = new Set(ctx.original.map((d) => d.date))
  for (let date = addDays(from, step); ; date = addDays(date, step)) {
    const info = ctx.dayMap[date]
    if (!info || own.has(date)) return false
    if (info.plannedId) return true
    if (!isFree(info)) return false
  }
}

/** Moves the start or end one workday earlier (-1) or later (1). Null when that isn't possible. */
export function moveEdge(draft: VacationDay[], edge: "start" | "end", by: 1 | -1, ctx: EditContext): VacationDay[] | null {
  const outwards = edge === "start" ? by === -1 : by === 1
  if (!outwards) {
    if (draft.length < 2) return null
    return edge === "start" ? draft.slice(1) : draft.slice(0, -1)
  }
  const last = edge === "start" ? draft[0] : draft[draft.length - 1]
  const date = nextWorkday(last.date, by, ctx)
  if (!date || touchesNeighbour(date, by, ctx)) return null

  const before = ctx.original.find((d) => d.date === date)
  const kinds = [...(before ? [before.poolType] : []), last.poolType, ...KIND_CYCLE]
  for (const poolType of kinds) {
    const day = { date, poolType, label: before?.label ?? last.label }
    const next = edge === "start" ? [day, ...draft] : [...draft, day]
    if (possible(next, ctx)) return next
  }
  return null
}

/**
 * Switches one day to the next kind that has days left. After the last kind the day is removed, and after that it comes
 * back. The only day left is never removed. Returns the same draft when nothing else is possible.
 */
export function cycleKind(draft: VacationDay[], date: string, ctx: EditContext): VacationDay[] {
  const day = draft.find((d) => d.date === date)
  const others = draft.filter((d) => d !== day)
  const label = (day ?? ctx.original.find((d) => d.date === date) ?? draft[0]).label
  for (const poolType of KIND_CYCLE.slice(day ? KIND_CYCLE.indexOf(day.poolType) + 1 : 0)) {
    const next = [...others, { date, poolType, label }].sort((a, b) => a.date.localeCompare(b.date))
    if (possible(next, ctx)) return next
  }
  if (!day) return draft
  if (others.length > 0) return others
  // The last one goes straight on to the first kind.
  const next = KIND_CYCLE.filter((k) => k !== day.poolType).map((poolType) => [{ ...day, poolType }]).find((d) => possible(d, ctx))
  return next ?? draft
}

/** The vacations the days make up when they all have the same name: a removed workday in the middle gives two. */
export function partsOf(days: VacationDay[], dayMap: DayMap): Array<{ start: string; end: string }> {
  const parts: Array<{ start: string; end: string }> = []
  for (const { date } of days) {
    const last = parts.at(-1)
    if (last && onlyFreeDaysBetween(dayMap, last.end, date)) last.end = date
    else parts.push({ start: date, end: date })
  }
  return parts
}

/** Every day as one kind, or null when that kind doesn't have enough days. */
export function setAllKinds(draft: VacationDay[], poolType: PoolType, ctx: EditContext): VacationDay[] | null {
  const next = draft.map((d) => ({ ...d, poolType }))
  return possible(next, ctx) ? next : null
}
