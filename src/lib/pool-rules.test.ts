import { describe, expect, it } from "vitest"
import {
  assignDays,
  balanceFor,
  balanceOn,
  calendarViewAnchor,
  inclusiveDayCount,
  kindsWithDaysLeft,
  mostPlanned,
  expiringGoFirst,
  pickPool,
  PLAN_ORDER,
  upcomingExpiries,
  type PoolInfo,
} from "./pool-rules"
import { eachDay } from "./date-key"
import type { PoolType } from "./day-map"

const JAN = { month: 1, day: 1 }
const APRIL = { month: 4, day: 1 }
const pool = (o: Partial<PoolInfo> = {}): PoolInfo => ({
  id: "s", poolType: "stored", label: null, total: 5, accrualDate: "2026-01-01", expiryDate: null, ...o,
})
const normal = (total = 25): PoolInfo => pool({ id: "n", poolType: "normal", total })
const days = (poolTypes: PoolType[], ...dates: string[]) => dates.map((date) => ({ date, poolTypes }))
const usage = (poolId: string, ...dates: string[]) => dates.map((date) => ({ poolId, date }))

describe("kindsWithDaysLeft", () => {
  const kinds = (pools: PoolInfo[], ...used: ReturnType<typeof usage>) => [...kindsWithDaysLeft(pools, used, "2027-05-10", JAN)]
  it("counts batches that haven't expired", () => {
    expect(kinds([pool(), pool({ id: "e", poolType: "extra", expiryDate: "2027-05-09" })])).toEqual(["stored"])
    expect(kinds([pool({ expiryDate: "2027-05-10" })])).toEqual(["stored"])
  })
  it("needs a whole day left", () => {
    expect(kinds([pool({ total: 1.5 })], ...usage("s", "2027-01-11"))).toEqual([])
    expect(kinds([pool({ total: 2 })], ...usage("s", "2027-01-11"))).toEqual(["stored"])
  })
})

describe("pickPool", () => {
  it("takes the batch that expires first, no expiry last", () => {
    const pools = [pool({ id: "none" }), pool({ id: "late", expiryDate: "2027-12-31" }), pool({ id: "soon", expiryDate: "2027-03-31" })]
    expect(pickPool(pools, () => 5, "2027-01-10", "stored")?.id).toBe("soon")
  })
  it("skips expired batches; the expiry date itself is fine, and so are dates before the batch was added", () => {
    const pools = [pool({ id: "s", accrualDate: "2026-03-01", expiryDate: "2026-06-30" })]
    const on = (date: string) => pickPool(pools, () => 5, date, "stored")?.id
    expect(on("2026-02-27")).toBe("s")
    expect(on("2026-06-30")).toBe("s")
    expect(on("2026-07-01")).toBeUndefined()
  })
  it("needs a whole day left", () => {
    expect(pickPool([pool()], () => 0.5, "2026-05-05", "stored")).toBeNull()
    expect(pickPool([pool()], () => 1.5, "2026-05-05", "stored")?.id).toBe("s")
  })
})

describe("assignDays", () => {
  it("follows the order of kinds and spills over when one is empty", () => {
    const r = assignDays(days(["stored", "normal"], "2026-03-02", "2026-03-03", "2026-03-04"), [normal(), pool({ total: 2 })], [], JAN)
    expect(r.assignments.map((a) => a.poolId)).toEqual(["s", "s", "n"])
    expect(r.missing).toEqual([])
  })
  it("empties the batch that expires first", () => {
    const pools = [pool({ id: "late", expiryDate: "2027-12-31" }), pool({ id: "soon", total: 1, expiryDate: "2026-12-31" })]
    const r = assignDays(days(["stored"], "2026-05-04", "2026-05-05"), pools, [], JAN)
    expect(r.assignments.map((a) => a.poolId)).toEqual(["soon", "late"])
  })
  it("uses each vacation year's own normal days and still pays later days after a miss", () => {
    const used = usage("n", ...Array.from({ length: 24 }, (_, i) => `2026-05-${String(i + 1).padStart(2, "0")}`))
    const r = assignDays(days(["normal"], "2027-03-30", "2027-03-31", "2027-04-01", "2027-04-02"), [normal()], used, APRIL)
    expect(r.assignments.map((a) => a.date)).toEqual(["2027-03-30", "2027-04-01", "2027-04-02"])
    expect(r.missing).toEqual(["2027-03-31"])
  })
  it("splits vacation years on the start day, not just the month", () => {
    const used = usage("n", "2026-04-13", "2026-04-14")
    const run = (date: string) => assignDays(days(["normal"], date), [normal(2)], used, { month: 4, day: 15 }).missing
    expect(run("2026-04-14")).toEqual(["2026-04-14"])
    expect(run("2026-04-15")).toEqual([])
  })
  it("shares saved days across vacation years", () => {
    expect(assignDays(days(["stored"], "2027-05-03"), [pool({ total: 1 })], usage("s", "2026-05-04"), JAN).missing).toEqual(["2027-05-03"])
  })
  it("each vacation year has its own number of normal days", () => {
    const raised = [{ ...normal(25), annual: [{ fromYear: 2027, days: 27 }] }]
    const used = [...usage("n", ...eachDay("2026-05-01", "2026-05-24")), ...usage("n", ...eachDay("2027-05-01", "2027-05-25"))]
    const r = assignDays(days(["normal"], "2026-12-30", "2026-12-31", "2027-01-04", "2027-01-05", "2027-01-07"), raised, used, JAN)
    expect(r.assignments.map((a) => a.date)).toEqual(["2026-12-30", "2027-01-04", "2027-01-05"])
    expect(balanceFor(raised, used, { start: "2026-01-01", end: "2026-12-31" }, "2026-12-26", JAN).normal).toBe(1)
    expect(balanceFor(raised, used, { start: "2027-01-01", end: "2027-12-31" }, "2026-12-26", JAN).normal).toBe(2)
    expect(balanceOn(raised, used, "2027-06-01", JAN).normal).toBe(2)
  })
  it("a batch added late in the year pays for days before that", () => {
    const pools = [normal(), pool({ accrualDate: "2026-12-26" })]
    expect(assignDays(days(["stored"], "2026-11-02"), pools, [], JAN).assignments[0]?.poolId).toBe("s")
    expect(balanceOn(pools, [], "2026-11-02", JAN).stored).toBe(5)
    expect(balanceFor(pools, [], { start: "2026-01-01", end: "2026-12-31" }, "2026-12-26", JAN).stored).toBe(5)
  })
  it("uses normal days before saved ones, unless the saved ones expire before the vacation year ends", () => {
    const kind = (date: string, expiryDate: string | null, accrual = JAN) =>
      assignDays(days([...PLAN_ORDER], date), [normal(), pool({ expiryDate })], [], accrual).assignments[0].poolType
    expect(kind("2026-12-28", null)).toBe("normal")
    expect(kind("2026-12-28", "2026-12-31")).toBe("stored")
    expect(kind("2026-12-28", "2027-01-31")).toBe("normal")
    expect(kind("2027-01-04", "2027-01-31")).toBe("stored")
    expect(kind("2027-02-01", "2027-03-31", APRIL)).toBe("stored")
    expect(kind("2027-02-01", "2027-04-30", APRIL)).toBe("normal")
  })
  it("saved and then extra days take over when the normal ones run out", () => {
    const pools = [normal(1), pool({ total: 1 }), pool({ id: "e", poolType: "extra", total: 1 })]
    const r = assignDays(days([...PLAN_ORDER], "2026-05-04", "2026-05-05", "2026-05-06", "2026-05-07"), pools, [], JAN)
    expect(r.assignments.map((a) => a.poolId)).toEqual(["n", "s", "e"])
    expect(r.missing).toEqual(["2026-05-07"])
  })
  it("a batch of 4.5 days pays for four", () => {
    const r = assignDays(days(["stored"], "2026-05-04", "2026-05-05", "2026-05-06", "2026-05-07", "2026-05-08"), [pool({ total: 4.5 })], [], JAN)
    expect(r.assignments).toHaveLength(4)
    expect(r.missing).toEqual(["2026-05-08"])
  })
})

describe("balanceFor", () => {
  const window = { start: "2026-04-01", end: "2027-03-31" }
  it("counts normal days in the window and saved and extra days over all time", () => {
    const pools = [normal(), pool({ total: 4.5 }), pool({ id: "e", poolType: "extra", total: 2 })]
    const used = [...usage("n", "2026-03-31", "2026-04-01", "2027-03-31", "2027-04-01"), ...usage("s", "2026-02-02", "2026-05-05", "2026-05-06", "2026-05-07"), ...usage("e", "2026-06-01")]
    expect(balanceFor(pools, used, window, "2026-11-16", APRIL)).toEqual({ normal: 23, stored: 0.5, extra: 1 })
  })
  it("ignores batches that expired before the later of its start and today", () => {
    const pools = [pool({ id: "b", expiryDate: "2026-11-15" }), pool({ id: "c", expiryDate: "2026-11-16", total: 3 })]
    expect(balanceFor(pools, [], window, "2026-11-16", APRIL).stored).toBe(3)
    const future = [pool({ expiryDate: "2027-05-01", total: 4 })]
    expect(balanceFor(future, [], { start: "2027-04-01", end: "2028-03-31" }, "2026-11-16", APRIL).stored).toBe(4)
    expect(balanceFor(future, [], { start: "2027-06-01", end: "2028-05-31" }, "2026-11-16", APRIL).stored).toBe(0)
  })
  it("goes below zero when more is planned than there is", () => {
    expect(balanceFor([normal(1)], usage("n", "2026-05-05", "2026-05-06"), window, "2026-11-16", APRIL).normal).toBe(-1)
  })
})

describe("balanceOn", () => {
  it("is what can pay on that date: whole days, own vacation year, valid batches, never negative", () => {
    const pools = [normal(2), pool({ total: 4.5, expiryDate: "2026-12-31" }), pool({ id: "e", poolType: "extra", total: 1 })]
    const used = [...usage("n", "2026-05-05"), ...usage("e", "2026-06-01", "2026-06-02")]
    expect(balanceOn(pools, used, "2026-07-01", JAN)).toEqual({ normal: 1, stored: 4, extra: 0 })
    expect(balanceOn(pools, used, "2027-07-01", JAN)).toEqual({ normal: 2, stored: 0, extra: 0 })
  })
})

describe("expiringGoFirst", () => {
  const first = (date: string, used = 0) =>
    expiringGoFirst([normal(), pool({ total: 1, expiryDate: "2027-01-31" })], usage("s", ...["2026-05-04"].slice(0, used)), date, JAN)
  it("is true while such a batch has a day left on that date", () => {
    expect(first("2027-01-04")).toBe(true)
    expect(first("2027-01-04", 1)).toBe(false)
    expect(first("2026-12-28")).toBe(false)
    expect(first("2027-02-01")).toBe(false)
  })
})

describe("mostPlanned", () => {
  const dates = ["2025-05-01", "2025-05-02", "2025-05-03", "2026-05-04", "2027-05-04", "2027-05-05"]
  it("counts one vacation year, or the busiest from a year on", () => {
    expect(mostPlanned(dates, JAN, 2026, false)).toBe(1)
    expect(mostPlanned(dates, JAN, 2026, true)).toBe(2)
    expect(mostPlanned(dates, JAN, 2028, true)).toBe(0)
  })
  it("handles a 29 February start", () => {
    expect(mostPlanned(["2027-02-27", "2027-02-28", "2027-03-01"], { month: 2, day: 29 }, 2027, false)).toBe(2)
  })
})

describe("upcomingExpiries", () => {
  it("lists each batch that has days left, earliest first", () => {
    const pools = [
      pool({ id: "a", total: 3, expiryDate: "2027-03-31" }),
      pool({ id: "b", total: 2, expiryDate: "2027-03-31" }),
      pool({ id: "used", total: 1, expiryDate: "2027-01-31" }),
      pool({ id: "gone", expiryDate: "2026-11-17" }),
      pool({ id: "e", poolType: "extra", total: 1, expiryDate: "2026-11-18" }),
      pool({ id: "never" }),
      normal(),
    ]
    expect(upcomingExpiries(pools, [...usage("a", "2026-05-05"), ...usage("used", "2026-05-06")], "2026-11-18", JAN)).toEqual([
      { poolId: "e", pool: "extra", date: "2026-11-18", left: 1 },
      { poolId: "a", pool: "stored", date: "2027-03-31", left: 2 },
      { poolId: "b", pool: "stored", date: "2027-03-31", left: 2 },
    ])
  })
})

describe("small helpers", () => {
  it("counts calendar days inclusively", () => {
    expect(inclusiveDayCount("2026-01-01", "2026-01-01")).toBe(1)
    expect(inclusiveDayCount("2026-01-01", "2026-12-31")).toBe(365)
  })
  it("anchors the calendar view on today inside the year, else 1 January", () => {
    expect(calendarViewAnchor(2026, "2026-11-16")).toBe("2026-11-16")
    expect(calendarViewAnchor(2027, "2026-11-16")).toBe("2027-01-01")
  })
})
