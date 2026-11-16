import { describe, expect, it } from "vitest"
import type { DayInfo, DayMap } from "@/lib/day-map"
import {
  availableOf,
  classifierFromDayMap,
  initialPlannerState,
  optimisticToken,
  plannerReducer,
  withoutPlanned,
  withPlanned,
  type PlannerAction,
} from "@/lib/planner-state"

const base = (o: Partial<DayInfo> = {}): DayInfo => ({ state: "default", baseState: "default", ...o })
const map = (): DayMap => ({
  "2026-11-16": base(),
  "2026-11-21": base({ state: "weekend", baseState: "weekend" }),
  "2026-12-24": base({ state: "half", baseState: "half", halfDayHolidayName: "Julafton", halfTopColor: "var(--surface)", halfBottomColor: "var(--cell-normal)" }),
  "2026-12-25": base({ state: "holiday", baseState: "holiday", holidayName: "Juldagen" }),
})
const run = (actions: PlannerAction[], dayMap = map()) => actions.reduce(plannerReducer, initialPlannerState(dayMap))
const t1 = optimisticToken(1)
const patch = { poolType: "normal" as const, isHalfDay: false, label: "Lov" }

describe("withPlanned / withoutPlanned", () => {
  it("restores the base state of weekends, holidays and half-day eves", () => {
    for (const date of ["2026-11-21", "2026-12-25", "2026-12-24", "2026-11-16"]) {
      const original = map()[date]
      const planned = withPlanned(original, { id: "x", poolType: "stored", isHalfDay: false, label: null })
      expect(planned.state).toBe("stored")
      expect(withoutPlanned(planned)).toMatchObject({ state: original.state, plannedId: undefined, plannedPoolType: undefined })
    }
  })
  it("shows a planned half day on a national eve as split", () => {
    const planned = withPlanned(map()["2026-12-24"], { id: "x", poolType: "extra", isHalfDay: true, label: null })
    expect(planned).toMatchObject({ state: "half", halfBottomColor: "var(--cell-extra)" })
    expect(withPlanned(map()["2026-12-24"], { id: "x", poolType: "extra", isHalfDay: false, label: null }).state).toBe("extra")
  })
})

describe("plannerReducer", () => {
  it("applies a save optimistically and swaps in the server entry", () => {
    const s = run([{ type: "optimistic-save", date: "2026-11-16", token: t1, patch }])
    expect(s.dayMap["2026-11-16"].plannedId).toBe(t1)
    const done = plannerReducer(s, { type: "saved", date: "2026-11-16", token: t1, entry: { id: "real", poolId: "p", poolType: "normal", isHalfDay: false, label: "Lov" } })
    expect(done.dayMap["2026-11-16"]).toMatchObject({ plannedId: "real", plannedPoolId: "p", plannedLabel: "Lov" })
    expect(done.undo).toEqual({})
  })

  it("rolls a failed save back for that date only", () => {
    const s = run([
      { type: "optimistic-save", date: "2026-11-16", token: t1, patch },
      { type: "optimistic-save", date: "2026-12-25", token: optimisticToken(2), patch },
      { type: "failed", token: t1 },
    ])
    expect(s.dayMap["2026-11-16"]).toEqual(map()["2026-11-16"])
    expect(s.dayMap["2026-12-25"].plannedId).toBe(optimisticToken(2))
  })

  it("does not overwrite a date that something else changed meanwhile", () => {
    const s = run([
      { type: "optimistic-save", date: "2026-11-16", token: t1, patch },
      { type: "merge", entries: [{ id: "range", date: "2026-11-16", poolType: "stored", isHalfDay: false, label: null }], label: "Resa" },
      { type: "failed", token: t1 },
    ])
    expect(s.dayMap["2026-11-16"]).toMatchObject({ plannedId: "range", plannedPoolType: "stored" })
  })

  it("does not resurrect a day after save then remove", () => {
    const saved = run([
      { type: "optimistic-save", date: "2026-11-16", token: t1, patch },
      { type: "saved", date: "2026-11-16", token: t1, entry: { id: "real", poolType: "normal", isHalfDay: false, label: null } },
    ])
    const t2 = optimisticToken(2)
    const removed = [
      { type: "optimistic-remove", date: "2026-11-16", token: t2 },
      { type: "removed", token: t2 },
    ] as PlannerAction[]
    const s = removed.reduce(plannerReducer, saved)
    expect(s.dayMap["2026-11-16"].plannedId).toBeUndefined()
    // a late "saved" for the first token is ignored
    const late = plannerReducer(s, { type: "saved", date: "2026-11-16", token: t1, entry: { id: "real", poolType: "normal", isHalfDay: false, label: null } })
    expect(late.dayMap["2026-11-16"].plannedId).toBeUndefined()
  })

  it("restores a removed day when the removal fails, unless it was planned again", () => {
    const planned: DayMap = { ...map(), "2026-11-16": withPlanned(base(), { id: "real", poolType: "normal", isHalfDay: false, label: null }) }
    const failed = run([{ type: "optimistic-remove", date: "2026-11-16", token: t1 }, { type: "failed", token: t1 }], planned)
    expect(failed.dayMap["2026-11-16"].plannedId).toBe("real")
    const replanned = run(
      [
        { type: "optimistic-remove", date: "2026-11-16", token: t1 },
        { type: "merge", entries: [{ id: "new", date: "2026-11-16", poolType: "extra", isHalfDay: false, label: null }], label: null },
        { type: "failed", token: t1 },
      ],
      planned,
    )
    expect(replanned.dayMap["2026-11-16"].plannedId).toBe("new")
  })

  it("merge keeps an existing label unless a new one is given and skips dates outside the map", () => {
    const withLabel: DayMap = { ...map(), "2026-11-16": withPlanned(base(), { id: "a", poolType: "normal", isHalfDay: false, label: "Kvar" }) }
    const s = run(
      [{ type: "merge", entries: [{ id: "b", date: "2026-11-16", poolType: "normal", isHalfDay: false, label: null }, { id: "c", date: "2030-01-01", poolType: "normal", isHalfDay: false, label: null }], label: null }],
      withLabel,
    )
    expect(s.dayMap["2026-11-16"].plannedLabel).toBe("Kvar")
    expect(s.dayMap["2030-01-01"]).toBeUndefined()
  })
})

describe("classifierFromDayMap", () => {
  const classify = classifierFromDayMap(
    { ...map(), "2026-11-21": withPlanned(map()["2026-11-21"], { id: "x", poolType: "normal", isHalfDay: false, label: null }) },
    (d) => (d === "2027-01-04" ? 1 : 0),
  )
  it("charges by base state and ignores planned entries", () => {
    expect(classify("2026-11-16").cost).toBe(1)
    expect(classify("2026-12-24")).toMatchObject({ cost: 0.5, isHalfDayEve: true })
    expect(classify("2026-12-25").cost).toBe(0)
    expect(classify("2026-11-21").cost).toBe(0)
  })
  it("falls back for dates outside the map", () => {
    expect(classify("2027-01-04").cost).toBe(1)
    expect(classify("2027-01-03").cost).toBe(0)
  })
})

describe("availableOf", () => {
  it("sums without float noise", () => expect(availableOf({ normal: 0.1, stored: 0.2, extra: 0 })).toBe(0.3))
})
