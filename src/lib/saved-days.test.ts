import { describe, expect, it } from "vitest"
import { eachDay } from "./date-key"
import type { PlannedEntry } from "./day-calendar"
import type { PoolType } from "./day-map"
import { assignDays, createLedger, PLAN_ORDER, type PoolInfo } from "./pool-rules"
import { sv } from "./copy/sv"
import { checkLeftover as checkIn, lawLimit, savedLines, savedYear, startDays, toSettle, withYearBatches, type Leftover, type SaveContext } from "./saved-days"

const checkLeftover = (year: number, wanted: Leftover | null, c: SaveContext) => checkIn(sv, year, wanted, c)

const DEC = "2026-12-26"
const JAN = "2027-01-10"
const plan = (poolId: string, from: string, n: number): PlannedEntry[] =>
  eachDay(from, "2032-12-31").slice(0, n).map((date) => ({ id: date, date, label: null, poolId, poolType: (poolId === "n" ? "normal" : "stored") as PoolType }))
const normal = (total = 25, annual: PoolInfo["annual"] = []): PoolInfo => ({ id: "n", poolType: "normal", label: null, total, annual, accrualDate: "2026-01-01", expiryDate: null })
const stored = (o: Partial<PoolInfo> = {}): PoolInfo => ({ id: "s", poolType: "stored", label: null, total: 5, accrualDate: "2026-01-01", expiryDate: null, ...o })
const row = (o: Partial<PoolInfo> = {}) => stored({ id: "r", label: "Från 2026", accrualDate: "2027-01-01", expiryDate: "2031-12-31", savedFrom: 2026, followsYear: true, ...o })
type Options = Partial<Omit<SaveContext, "settings">> & { settings?: Partial<SaveContext["settings"]> }
const ctx = ({ settings, ...o }: Options = {}): SaveContext => ({
  pools: [normal()], planned: plan("n", "2026-06-01", 18), todayKey: DEC, ...o,
  settings: { accrualMonth: 1, accrualDay: 1, autoSave: true, autoSaveLimit: null, ...settings },
})
const batches = (c: SaveContext) => withYearBatches(c.pools, c).filter((p) => p.savedFrom)

describe("how many days are saved", () => {
  it.each([
    [25, 18, null, 5],
    [25, 23, null, 2],
    [25, 25, null, 0],
    [25, 27, null, 0],
    [20, 10, null, 0],
    [30, 18, null, 10],
    [24.5, 10, null, 4],
    [25, 18, 7, 7],
    [25, 18, 9, 7],
    [25, 18, 0, 0],
  ])("%s a year, %s planned, own limit %s: %s", (days, taken, autoSaveLimit, saved) => {
    const c = ctx({ pools: [normal(days)], planned: plan("n", "2026-05-01", taken), settings: { autoSaveLimit } })
    expect(savedYear(2026, c)).toEqual({ year: 2026, days: saved, blocked: null })
    expect(batches(c).map((p) => p.total)).toEqual(saved ? [saved] : [])
  })
  it("the law's limit is what is over 20", () => expect([15, 20, 25, 30].map(lawLimit)).toEqual([0, 0, 5, 10]))
})

describe("reasons not to save", () => {
  const why = (o: Options, year = 2026) => savedYear(year, ctx(o)).blocked
  it("turned off, nothing planned, saved days used, decided by hand, or too long ago", () => {
    expect(why({ settings: { autoSave: false } })).toBe("off")
    expect(why({ planned: [] })).toBe("nothing-planned")
    expect(why({ planned: plan("n", "2027-06-01", 5) })).toBe("nothing-planned")
    expect(why({ pools: [normal(), stored()], planned: [...plan("n", "2026-06-01", 18), ...plan("s", "2026-08-03", 1)] })).toBe("saved-used")
    expect(why({ pools: [normal(), row({ followsYear: false, total: 0 })] })).toBe("decided")
    expect(why({ planned: plan("n", "2025-06-01", 18) }, 2025)).toBe("too-old")
  })
  it("asks when days were added by hand around the end of the year", () => {
    const added = (accrualDate: string) => why({ pools: [normal(), stored({ accrualDate })], todayKey: "2027-04-02" })
    expect([added("2026-09-30"), added("2026-10-01"), added("2027-03-31"), added("2027-04-01")]).toEqual([null, "ask", "ask", null])
    expect(why({ pools: [normal(), stored({ poolType: "extra", accrualDate: DEC })] })).toBeNull()
  })
  it("says what it would have been", () => {
    expect(savedYear(2026, ctx({ settings: { autoSave: false } })).days).toBe(5)
    expect(savedYear(2026, ctx({ pools: [normal(), row({ followsYear: false, total: 3 })] })).days).toBe(3)
  })
  it("days already planned from the batch stay, and nothing more", () => {
    const planned = [...plan("n", "2026-06-01", 18), ...plan("r", "2027-03-01", 3)]
    expect(batches(ctx({ pools: [normal(), row()], planned, settings: { autoSave: false } })).map((p) => p.total)).toEqual([3])
    expect(batches(ctx({ pools: [normal(), row()], planned, settings: { autoSaveLimit: 2 } })).map((p) => p.total)).toEqual([3])
    expect(batches(ctx({ pools: [normal(), row()], planned })).map((p) => p.total)).toEqual([5])
  })
})

describe("the batch", () => {
  const one = (settings: Options["settings"], todayKey = "2027-06-01", planned = plan("n", "2026-06-01", 18)) => batches(ctx({ settings, todayKey, planned }))[0]
  it("has the year's name, its first day in the next one, and five years", () => {
    expect(one({})).toEqual({
      id: "year:2026", poolType: "stored", label: "Från 2026", total: 5, accrualDate: "2027-01-01", expiryDate: "2031-12-31", savedFrom: 2026, followsYear: true,
    })
    expect(one({ accrualMonth: 4 })).toMatchObject({ label: "Från 2026/27", accrualDate: "2027-04-01", expiryDate: "2032-03-31" })
    expect(one({ accrualMonth: 2, accrualDay: 29 })).toMatchObject({ accrualDate: "2027-02-28", expiryDate: "2032-02-28" })
  })
  it("isn't there for a year that hasn't started", () => {
    const planned = [...plan("n", "2026-06-01", 18), ...plan("n", "2027-06-01", 18)]
    expect(batches(ctx({ planned })).map((p) => p.savedFrom)).toEqual([2026])
    expect(batches(ctx({ planned, todayKey: "2027-01-01" })).map((p) => p.savedFrom)).toEqual([2026, 2027])
  })
  it("a row follows the start of the vacation year, and working it out again changes nothing", () => {
    const c = ctx({ pools: [normal(), row()], settings: { accrualMonth: 4 } })
    const once = withYearBatches(c.pools, c)
    expect(once[1]).toMatchObject({ id: "r", label: "Från 2026/27", accrualDate: "2027-04-01" })
    expect(withYearBatches(once, c)).toEqual(once)
  })
  it("one that was never used is gone when it has expired", () => expect(batches(ctx({ todayKey: "2032-01-01" }))).toEqual([]))
  it("leaves other batches alone", () => {
    const fixed = row({ followsYear: false, total: 2, label: "Mina" })
    expect(withYearBatches([normal(), stored(), fixed], ctx({ pools: [normal(), stored(), fixed] }))).toEqual([normal(), stored(), fixed])
  })
  it("no day is paid with twice over New Year", () => {
    const c = ctx({ pools: [normal(25, [{ fromYear: 2027, days: 0 }])], planned: plan("n", "2026-05-01", 21) })
    const pools = withYearBatches(c.pools, c)
    const days = eachDay("2026-12-28", "2027-01-08").map((date) => ({ date, poolTypes: PLAN_ORDER }))
    const { assignments } = assignDays(days, pools, c.planned, { month: 1, day: 1 })
    expect(assignments).toHaveLength(4)
    expect(assignments.map((a) => a.poolId)).toEqual(["n", "n", "n", "n"])
  })
})

describe("toSettle", () => {
  it("fixes ended years at what they had", () => {
    expect(toSettle(ctx({ todayKey: JAN }))).toEqual([{ poolId: "year:2026", year: 2026, days: 5 }])
    expect(toSettle(ctx({ todayKey: JAN, pools: [normal(), row()] }))).toEqual([{ poolId: "r", year: 2026, days: 5 }])
    expect(toSettle(ctx())).toEqual([])
  })
  it("leaves a question, a decision and a year without days alone", () => {
    expect(toSettle(ctx({ todayKey: JAN, pools: [normal(), stored({ accrualDate: DEC })] }))).toEqual([])
    expect(toSettle(ctx({ todayKey: JAN, pools: [normal(), row({ followsYear: false })] }))).toEqual([])
    expect(toSettle(ctx({ todayKey: JAN, planned: plan("n", "2026-05-01", 25) }))).toEqual([])
    expect(toSettle(ctx({ todayKey: JAN, settings: { autoSave: false } }))).toEqual([])
  })
  it("remembers 0 when the new settings would give days to a year that had none", () => {
    const zero = [{ poolId: "year:2026", year: 2026, days: 0 }]
    const on = ctx().settings
    expect(toSettle(ctx({ todayKey: JAN, settings: { autoSaveLimit: 0 } }), on)).toEqual(zero)
    expect(toSettle(ctx({ todayKey: JAN, settings: { autoSave: false } }), on)).toEqual(zero)
    // Ten of the days in 2026/27 are in 2027, so that 2026 would get days left if the year started in January.
    const april = ctx({ todayKey: "2027-04-10", planned: [...plan("n", "2026-06-01", 15), ...plan("n", "2027-02-01", 10)], settings: { accrualMonth: 4 } })
    expect(toSettle(april, on)).toEqual(zero)
    expect(toSettle(april)).toEqual([])
  })
  it("nothing changes for the old year afterwards: a raise, another limit, turning it off, another start", () => {
    const settled = row({ followsYear: false, total: 5 })
    const changes: Options[] = [
      { pools: [normal(25, [{ fromYear: 2027, days: 30 }]), settled] },
      { settings: { autoSaveLimit: 1 }, pools: [normal(), settled] },
      { settings: { autoSave: false }, pools: [normal(), settled] },
      { settings: { accrualMonth: 4 }, pools: [normal(), settled] },
    ]
    for (const change of changes) expect(batches(ctx({ todayKey: JAN, ...change }))).toEqual([settled])
  })
})

describe("checkLeftover", () => {
  const check = (days: number, o: Options = {}, expiryDate: string | null = null) => checkLeftover(2026, { days, expiryDate, follows: false }, ctx(o))
  const three = { pools: [normal(), row()], planned: [...plan("n", "2026-06-01", 18), ...plan("r", "2027-03-01", 3)] }
  it("allows everything that is left, more than the law's limit too", () => {
    expect([check(0), check(7)]).toEqual([null, null])
    expect(check(8)).toBe("Du har bara 7 dagar kvar 2026.")
    expect(check(7, three)).toBeNull()
  })
  it("not below what is planned from the batch", () => {
    expect(check(2, three)).toBe("Du har redan planerat 3 av dem.")
    expect(checkLeftover(2026, null, ctx(three))).toBe("Du har redan planerat 3 av dem.")
    expect(checkLeftover(2026, null, ctx())).toBeNull()
  })
  it("not for a year that hasn't started, and not days that expire before they can be used", () => {
    expect(checkLeftover(2027, { days: 1, expiryDate: null, follows: false }, ctx())).not.toBeNull()
    expect(check(5, {}, "2026-12-31")).toBe("Dagarna kan användas från 1 januari 2027. Välj ett senare datum.")
    expect(check(5, {}, "2027-01-01")).toBeNull()
  })
})

describe("startDays", () => {
  const start = (from: "banner" | "list", o: Options = {}) => {
    const c = ctx(o)
    return startDays(2026, from, { ...c, pools: withYearBatches(c.pools, c) })
  }
  const fixed = [normal(), row({ followsYear: false })]
  const used = { pools: [normal(), row()], planned: [...plan("n", "2026-06-01", 18), ...plan("r", "2027-03-01", 3)] }

  it.each([DEC, JAN])("from the banner it's every day that is left, on %s", (todayKey) => {
    expect(start("banner", { todayKey })).toBe(7)
    expect(start("banner", { todayKey, pools: fixed })).toBe(7)
    expect(start("banner", { todayKey, settings: { autoSave: false } })).toBe(7)
    expect(start("banner", { todayKey, ...used })).toBe(7)
    expect(start("banner", { todayKey, pools: [normal(25.5)] })).toBe(7)
  })
  it.each([DEC, JAN])("from the list it's the number that is saved now, on %s", (todayKey) => {
    expect(start("list", { todayKey })).toBe(5)
    expect(start("list", { todayKey, pools: [normal(), row({ followsYear: false, total: 3 })] })).toBe(3)
    expect(start("list", { todayKey, ...used, settings: { autoSave: false } })).toBe(3)
  })
  it("never below what is already planned from the batch", () => {
    const planned = [...plan("n", "2026-06-01", 23), ...plan("r", "2027-03-01", 3)]
    expect([start("banner", { ...used, planned }), start("list", { ...used, planned })]).toEqual([3, 3])
  })
  it("the banner's number may be saved, and then nothing is lost. Undoing gives back the automatic batch", () => {
    const c = ctx()
    const days = start("banner")
    expect(checkLeftover(2026, { days, expiryDate: "2031-12-31", follows: false }, c)).toBeNull()
    const saved = [normal(), row({ followsYear: false, total: days })]
    expect(createLedger(saved, c.planned, { month: 1, day: 1 }).left(saved[0], DEC)).toBe(0)
    expect(checkLeftover(2026, null, { ...c, pools: saved })).toBeNull()
    expect(checkLeftover(2026, { days: 5, expiryDate: "2031-12-31", follows: true }, { ...c, pools: saved })).toBeNull()
  })
})

describe("savedLines", () => {
  const lines = (shown: number, o: Options = {}) => {
    const c = ctx(o)
    return savedLines(shown, { ...c, pools: withYearBatches(c.pools, c) })
  }
  it("is shown in the year the days come from and in the next", () => {
    expect(lines(2026)).toEqual([{ year: 2026, days: 5, kind: "to-next" }])
    expect(lines(2027)).toEqual([{ year: 2026, days: 5, kind: "from-last" }])
    expect(lines(2028)).toEqual([])
    expect(lines(2025)).toEqual([])
  })
  it("goes away in the next year when the days are used up or fixed", () => {
    const planned = [...plan("n", "2026-06-01", 18), ...plan("r", "2027-03-01", 5)]
    expect(lines(2027, { pools: [normal(), row()], planned })).toEqual([])
    expect(lines(2027, { pools: [normal(), row({ followsYear: false })] })).toEqual([])
    expect(lines(2026, { pools: [normal(), row({ followsYear: false })] })).toEqual([{ year: 2026, days: 5, kind: "to-next" }])
    expect(lines(2026, { pools: [normal(), row({ followsYear: false, total: 0 })] })).toEqual([])
  })
  it("is a question when the days may have been added already, but not when there is nothing to save", () => {
    const pools = [normal(), stored({ accrualDate: DEC })]
    expect(lines(2026, { pools })).toEqual([{ year: 2026, days: 5, planned: 0, kind: "ask" }])
    expect(lines(2027, { pools })).toEqual([{ year: 2026, days: 5, planned: 0, kind: "ask" }])
    // Days that are planned already can't be taken back by the answer.
    const planned = [...plan("n", "2026-06-01", 18), ...plan("r", "2027-03-01", 3)]
    expect(lines(2026, { pools: [...pools, row()], planned })).toEqual([{ year: 2026, days: 5, planned: 3, kind: "ask" }])
    expect(lines(2026, { pools, planned: plan("n", "2026-05-01", 25) })).toEqual([])
  })
})

it("the ledger and the batch agree on what is left", () => {
  const c = ctx()
  const pools = withYearBatches(c.pools, c)
  const ledger = createLedger(pools, c.planned, { month: 1, day: 1 })
  expect([ledger.left(pools[0], DEC), ledger.left(pools[1], JAN)]).toEqual([7, 5])
})
