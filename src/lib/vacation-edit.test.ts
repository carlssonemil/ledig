import { describe, expect, it } from "vitest"
import type { PlannedEntry } from "./day-calendar"
import type { BaseState, DayMap, PoolType } from "./day-map"
import { addDays, dayOfWeek, eachDay } from "./date-key"
import type { PoolInfo } from "./pool-rules"
import { cycleKind, moveEdge, resolveVacationEdit, setAllKinds, type EditContext, type VacationDay } from "./vacation-edit"

const accrual = { month: 1, day: 1 }
const pool = (id: string, poolType: PoolType, total: number, expiryDate: string | null = null): PoolInfo => ({
  id, poolType, label: null, total, accrualDate: "2026-01-01", expiryDate,
})
const entry = (date: string, poolId: string, poolType: PoolType, label: string | null = "Sommar"): PlannedEntry => ({ id: date, date, poolId, poolType, label })
const day = (date: string, poolType: PoolType, label: string | null = "Sommar"): VacationDay => ({ date, poolType, label })

describe("resolveVacationEdit", () => {
  const planned = [entry("2027-07-05", "n", "normal"), entry("2027-07-06", "s1", "stored")]
  const expected = [day("2027-07-05", "normal"), day("2027-07-06", "stored")]

  it("keeps the batch of a day whose kind is unchanged, even an expired or overdrawn one", () => {
    const pools = [pool("n", "normal", 25), pool("s1", "stored", 0, "2027-01-31"), pool("s2", "stored", 5)]
    const r = resolveVacationEdit({ planned, expected, next: expected.map((d) => ({ ...d, label: "Resa" })), pools, accrual })
    expect(r).toMatchObject({ ok: true, remove: [], write: [{ date: "2027-07-05", poolId: "n", label: "Resa" }, { date: "2027-07-06", poolId: "s1", label: "Resa" }] })
  })
  it("gives new and changed days the batch expiring first, after freeing removed and changed days", () => {
    const pools = [pool("n", "normal", 1), pool("s1", "stored", 1, "2027-12-31"), pool("s2", "stored", 1, "2028-12-31")]
    const next = [day("2027-07-05", "stored"), day("2027-07-07", "normal")]
    const r = resolveVacationEdit({ planned, expected, next, pools, accrual })
    expect(r).toMatchObject({ ok: true, remove: ["2027-07-06"] })
    expect(r.ok && r.write.map((w) => w.poolId)).toEqual(["s1", "n"])
  })
  it("refuses when the vacation changed since it was opened", () => {
    const pools = [pool("n", "normal", 25), pool("s1", "stored", 5)]
    const run = (p: PlannedEntry[], next = expected) => resolveVacationEdit({ planned: p, expected, next, pools, accrual })
    const changed = { ok: false, reason: "changed", error: "Ledigheten har ändrats sedan du öppnade den. Stäng och öppna den igen." }
    expect(run([planned[0]])).toEqual(changed)
    expect(run([planned[0], entry("2027-07-06", "n", "normal")])).toEqual(changed)
    expect(run([planned[0], entry("2027-07-06", "s1", "stored", "Annat")])).toEqual(changed)
    expect(run([...planned, entry("2027-07-07", "n", "normal", "Annat")], [...expected, day("2027-07-07", "normal")])).toEqual(changed)
  })
  it("undoing a delete is refused when the batch has been used up since", () => {
    const r = resolveVacationEdit({ planned: [entry("2027-08-02", "s1", "stored", "Annat")], expected: [], next: [day("2027-07-06", "stored")], pools: [pool("s1", "stored", 1)], accrual })
    expect(r).toEqual({ ok: false, reason: "short", error: "Dagarna räcker inte." })
  })
  describe("undoing with the places the days had", () => {
    const five = Array.from({ length: 5 }, (_, i) => `2027-07-${12 + i}`)
    const deleted = five.map((d) => entry(d, "n", "normal"))
    const others = Array.from({ length: 21 }, (_, i) => entry(addDays("2027-03-01", i), "n", "normal", "Annat"))
    const days = five.map((d) => day(d, "normal"))
    const pools = [pool("n", "normal", 25), pool("s1", "stored", 1, "2027-01-31")]
    const removal = resolveVacationEdit({ planned: [...others, ...deleted], expected: days, next: [], pools, accrual })
    const restore = removal.ok ? removal.restore : []

    it("works although too many days were planned from the start", () => {
      expect(restore[0]).toEqual({ date: "2027-07-12", poolId: "n", level: 26 })
      const back = resolveVacationEdit({ planned: others, expected: [], next: days, pools, accrual, restore })
      expect(back.ok && back.write.map((w) => w.poolId)).toEqual(["n", "n", "n", "n", "n"])
    })
    it("is refused when one of the days has been used since", () => {
      const since = [...others, entry("2027-09-01", "n", "normal", "Nytt")]
      expect(resolveVacationEdit({ planned: since, expected: [], next: days, pools, accrual, restore }).ok).toBe(false)
    })
    it("gives a day back to its own batch, even one that has expired", () => {
      const next = [day("2027-07-06", "stored")]
      const back = resolveVacationEdit({ planned: [], expected: [], next, pools, accrual, restore: [{ date: "2027-07-06", poolId: "s1", level: 1 }] })
      expect(back.ok && back.write[0].poolId).toBe("s1")
    })
    it("ignores a batch of another kind or somebody else's", () => {
      const next = [day("2027-07-06", "stored")]
      for (const poolId of ["n", "unknown"]) {
        expect(resolveVacationEdit({ planned: [], expected: [], next, pools, accrual, restore: [{ date: "2027-07-06", poolId, level: 9 }] }).ok).toBe(false)
      }
    })
  })
  it("deletes, and an undo restores each day's own name", () => {
    const pools = [pool("n", "normal", 25), pool("s1", "stored", 5)]
    expect(resolveVacationEdit({ planned, expected, next: [], pools, accrual })).toMatchObject({ ok: true, remove: ["2027-07-05", "2027-07-06"], write: [] })
    const back = resolveVacationEdit({ planned: [], expected: [], next: [day("2027-07-05", "normal", null), day("2027-07-06", "stored", "Resa")], pools, accrual })
    expect(back.ok && back.write.map((w) => w.label)).toEqual([null, "Resa"])
  })
})

/** 28 June to 30 July 2027. Mondays 28 June, 5, 12, 19, 26 July. */
function context(original: VacationDay[], o: { others?: VacationDay[]; pools?: PoolInfo[]; free?: string[] } = {}): EditContext {
  const planned = [...original, ...(o.others ?? [])].map((d) => entry(d.date, d.poolType[0], d.poolType, d.label))
  const dayMap: DayMap = {}
  for (const date of eachDay("2027-06-28", "2027-07-30")) {
    const base: BaseState = o.free?.includes(date) ? "holiday" : [0, 6].includes(dayOfWeek(date)) ? "weekend" : "default"
    const p = planned.find((x) => x.date === date)
    dayMap[date] = { state: p?.poolType ?? base, baseState: base, ruleState: base, plannedId: p?.id, plannedPoolType: p?.poolType, plannedLabel: p?.label }
  }
  return { original, dayMap, planned, accrual, pools: o.pools ?? [pool("n", "normal", 25), pool("s", "stored", 5), pool("e", "extra", 1)] }
}
const span = (from: string, n: number, kind: PoolType = "normal") => Array.from({ length: n }, (_, i) => day(addDays(from, i), kind))
const dates = (d: VacationDay[] | null) => d?.map((x) => x.date)

describe("moveEdge", () => {
  const week = span("2027-07-12", 5)
  it("moves out past free days and takes the edge day's kind", () => {
    const draft = [...span("2027-07-12", 4), day("2027-07-16", "stored")]
    expect(moveEdge(draft, "end", 1, context(draft))?.at(-1)).toEqual(day("2027-07-19", "stored"))
    expect(moveEdge(week, "start", -1, context(week, { free: ["2027-07-09"] }))?.[0]).toEqual(day("2027-07-08", "normal"))
  })
  it("falls back to a kind that can pay, and stops when none can", () => {
    const pools = [pool("n", "normal", 5), pool("s", "stored", 0), pool("e", "extra", 1)]
    const once = moveEdge(week, "end", 1, context(week, { pools }))
    expect(once?.at(-1)).toEqual(day("2027-07-19", "extra"))
    expect(moveEdge(once!, "end", 1, context(week, { pools }))).toBeNull()
  })
  it("moves in one workday but never removes the last day", () => {
    expect(dates(moveEdge(week, "start", 1, context(week)))).toEqual(dates(week)!.slice(1))
    expect(moveEdge(span("2027-07-12", 1), "end", -1, context(span("2027-07-12", 1)))).toBeNull()
  })
  it("puts a day back with the kind it had", () => {
    const original = [...span("2027-07-12", 4), day("2027-07-16", "extra")]
    const shorter = moveEdge(original, "end", -1, context(original))!
    expect(moveEdge(shorter, "end", 1, context(original))).toEqual(original)
  })
  it("stops one workday before the next vacation so they do not merge", () => {
    const others = [day("2027-07-21", "normal", null)]
    const one = moveEdge(week, "end", 1, context(week, { others }))
    expect(dates(one)?.at(-1)).toBe("2027-07-19")
    expect(moveEdge(one!, "end", 1, context(week, { others }))).toBeNull()
  })
  it("stops at the edge of the loaded months", () => {
    const first = span("2027-06-28", 2)
    expect(moveEdge(first, "start", -1, context(first))).toBeNull()
  })
})

describe("kinds", () => {
  const two = span("2027-07-12", 2)
  it("cycles normal, saved, extra", () => {
    const ctx = context(two)
    const a = cycleKind(two, "2027-07-12", ctx)
    const b = cycleKind(a, "2027-07-12", ctx)
    expect([a, b, cycleKind(b, "2027-07-12", ctx)].map((d) => d[0].poolType)).toEqual(["stored", "extra", "normal"])
  })
  it("skips kinds that can't pay and leaves the draft alone when only one works", () => {
    const pools = [pool("n", "normal", 25), pool("s", "stored", 0), pool("e", "extra", 1)]
    expect(cycleKind(two, "2027-07-12", context(two, { pools }))[0].poolType).toBe("extra")
    expect(cycleKind(two, "2027-07-12", context(two, { pools: pools.slice(0, 1) }))).toBe(two)
  })
  it("switches every day at once only when that kind can pay for all of them", () => {
    expect(setAllKinds(two, "stored", context(two))?.map((d) => d.poolType)).toEqual(["stored", "stored"])
    expect(setAllKinds(two, "extra", context(two))).toBeNull()
    const mixed = [day("2027-07-12", "extra"), day("2027-07-13", "normal")]
    const pools = [pool("n", "normal", 25), pool("e", "extra", 2)]
    expect(setAllKinds(mixed, "extra", context(mixed, { pools }))).not.toBeNull()
  })
})
