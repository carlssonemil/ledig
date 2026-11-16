import type { DayClass, DayClassifier } from "@/lib/day-calendar"
import type { DayInfo, DayMap, PoolType } from "@/lib/day-map"

/** What a planned day looks like in the day map (the server's entry plus the label the user typed). */
export type PlannedPatch = {
  id: string
  poolId?: string
  poolType: PoolType
  isHalfDay: boolean
  label: string | null
}

const round1 = (n: number) => +n.toFixed(1)

/** Days left per pool type for the viewed accrual window. */
export type Balance = Record<PoolType, number>
export const availableOf = (b: Balance) => round1(b.normal + b.stored + b.extra)

const EMPTY_PLAN = {
  plannedId: undefined,
  plannedLabel: undefined,
  plannedIsHalfDay: undefined,
  plannedPoolId: undefined,
  plannedPoolType: undefined,
} as const

/** A cell with a planned day on it. A national half-day eve planned as half day shows the split colours. */
export function withPlanned(info: DayInfo | undefined, p: PlannedPatch): DayInfo {
  const base: DayInfo = info ?? { state: "default" }
  const split = !!base.halfDayHolidayName && p.isHalfDay
  return {
    ...base,
    baseState: base.baseState ?? (base.plannedId ? "default" : base.state),
    state: split ? "half" : p.poolType,
    halfTopColor: split ? "var(--surface)" : undefined,
    halfBottomColor: split ? `var(--cell-${p.poolType})` : undefined,
    plannedId: p.id,
    plannedLabel: p.label,
    plannedIsHalfDay: p.isHalfDay,
    plannedPoolId: p.poolId,
    plannedPoolType: p.poolType,
  }
}

/** A cell with its planned day removed, back to whatever the date is on its own (weekend, holiday, eve, workday). */
export function withoutPlanned(info: DayInfo | undefined): DayInfo {
  const base: DayInfo = info ?? { state: "default" }
  const state = base.baseState ?? "default"
  const half = state === "half"
  return {
    ...base,
    state,
    halfTopColor: half ? "var(--surface)" : undefined,
    halfBottomColor: half ? "var(--cell-normal)" : undefined,
    ...EMPTY_PLAN,
  }
}

/* ---------------------------------------------------------------- reducer (optimistic apply / per-date rollback) */

type Undo = { date: string; previous: DayInfo | undefined; kind: "save" | "remove" }

export type PlannerState = { dayMap: DayMap; undo: Record<string, Undo> }

export type PlannerAction =
  | { type: "reset"; dayMap: DayMap }
  | { type: "optimistic-save"; date: string; token: string; patch: Omit<PlannedPatch, "id"> }
  | { type: "optimistic-remove"; date: string; token: string }
  /** The server accepted the save: swap the optimistic entry for the real one. */
  | { type: "saved"; date: string; token: string; entry: PlannedPatch }
  | { type: "removed"; token: string }
  /** The server refused or the call failed: restore this date only (and only if nothing else touched it since). */
  | { type: "failed"; token: string }
  /** Entries stored by the server (range planning); labels are kept unless a new one was given. */
  | { type: "merge"; entries: Array<PlannedPatch & { date: string }>; label: string | null }

export const initialPlannerState = (dayMap: DayMap): PlannerState => ({ dayMap, undo: {} })

const OPTIMISTIC = "pending:"
export const optimisticToken = (n: number) => `${OPTIMISTIC}${n}`

function dropUndo(undo: PlannerState["undo"], token: string) {
  const rest = { ...undo }
  delete rest[token]
  return rest
}

export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState {
  const { dayMap, undo } = state
  switch (action.type) {
    case "reset":
      return { dayMap: action.dayMap, undo: {} }

    case "optimistic-save": {
      const previous = dayMap[action.date]
      return {
        dayMap: { ...dayMap, [action.date]: withPlanned(previous, { ...action.patch, id: action.token }) },
        undo: { ...undo, [action.token]: { date: action.date, previous, kind: "save" } },
      }
    }

    case "optimistic-remove": {
      const previous = dayMap[action.date]
      return {
        dayMap: { ...dayMap, [action.date]: withoutPlanned(previous) },
        undo: { ...undo, [action.token]: { date: action.date, previous, kind: "remove" } },
      }
    }

    case "saved": {
      const cell = dayMap[action.date]
      const rest = dropUndo(undo, action.token)
      // Someone else (a range save, a reload) already replaced the optimistic entry: leave their result.
      if (cell?.plannedId !== action.token) return { dayMap, undo: rest }
      return { dayMap: { ...dayMap, [action.date]: withPlanned(cell, action.entry) }, undo: rest }
    }

    case "removed":
      return { dayMap, undo: dropUndo(undo, action.token) }

    case "failed": {
      const entry = undo[action.token]
      const rest = dropUndo(undo, action.token)
      if (!entry) return { dayMap, undo: rest }
      const cell = dayMap[entry.date]
      const untouched = entry.kind === "save" ? cell?.plannedId === action.token : !cell?.plannedId
      if (!untouched || !entry.previous) return { dayMap, undo: rest }
      return { dayMap: { ...dayMap, [entry.date]: entry.previous }, undo: rest }
    }

    case "merge": {
      const next = { ...dayMap }
      for (const e of action.entries) {
        const prev = next[e.date]
        if (!prev) continue // outside the loaded months
        next[e.date] = withPlanned(prev, { ...e, label: action.label ?? prev.plannedLabel ?? null })
      }
      return { dayMap: next, undo }
    }
  }
}

/* ------------------------------------------------------------------- client-side classifier built from the day map */

const baseCost = (state: DayInfo["state"]): 1 | 0.5 | 0 => (state === "default" ? 1 : state === "half" ? 0.5 : 0)

/**
 * A DayClassifier for client components, derived from the already classified day map (so it needs no holiday
 * data and no database code). Dates outside the loaded months fall back to `fallbackCost`.
 */
export function classifierFromDayMap(dayMap: DayMap, fallbackCost: (date: string) => number): DayClassifier {
  return (date): DayClass => {
    const info = dayMap[date]
    if (!info) {
      const cost = fallbackCost(date) > 0 ? 1 : 0
      return { kind: cost ? "default" : "weekend", cost, isHalfDayEve: false }
    }
    const kind = info.plannedId ? (info.baseState ?? "default") : info.state
    return {
      kind,
      cost: baseCost(kind),
      holidayName: info.holidayName,
      halfDayHolidayName: info.halfDayHolidayName,
      isHalfDayEve: !!info.halfDayHolidayName,
    }
  }
}

export function plannedDatesOf(dayMap: DayMap): string[] {
  return Object.keys(dayMap).filter((k) => dayMap[k].plannedId)
}
