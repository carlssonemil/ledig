import { daysInYear, yearOf } from "@/lib/annual-days"
import type { Copy } from "@/lib/copy/sv"
import type { PlannedEntry } from "@/lib/day-calendar"
import { addMonths } from "@/lib/date-key"
import { accrualWindowForDate } from "@/lib/planning-utils"
import { createLedger, type Accrual, type AccrualWindow, type PoolInfo } from "@/lib/pool-rules"
import type { Settings } from "@/lib/settings-row"
import { yearTitle } from "@/lib/year-copy"

/**
 * Normal days that are left when a vacation year ends are saved to the next one. What Ledig does on its own follows the
 * law. What the user does by hand is only limited by how many days are left.
 */

/** Years that ended before this was released are never saved from. */
export const AUTO_SAVE_SINCE = "2026-12-26"
/** A batch added by hand this close to the end of a year may already hold its days. */
const ASK_MONTHS = 3
const MAX_YEARS = 5

export type SaveContext = {
  pools: PoolInfo[]
  planned: readonly PlannedEntry[]
  settings: Pick<Settings, "accrualMonth" | "accrualDay" | "autoSave" | "autoSaveLimit">
  todayKey: string
}
export type SavedYear = {
  year: number
  /** Whole days that are saved, or would be if nothing blocked it. */
  days: number
  /** Why nothing is saved automatically. */
  blocked: null | "off" | "nothing-planned" | "saved-used" | "decided" | "too-old" | "ask"
}

/** The id of a batch that has no row yet. It gets one when the first day from it is planned. */
export const yearBatchId = (year: number) => `year:${year}`

/** Days over 20 may be saved. */
export const lawLimit = (daysPerYear: number) => Math.max(0, Math.floor(daysPerYear) - 20)

const accrualOf = ({ settings }: Pick<SaveContext, "settings">): Accrual => ({ month: settings.accrualMonth, day: settings.accrualDay })
const windowOfYear = (year: number, accrual: Accrual): AccrualWindow => accrualWindowForDate(`${year}-12-31`, accrual.month, accrual.day)
const usedFrom = (pool: PoolInfo | undefined, planned: readonly PlannedEntry[]) => (pool ? planned.filter((p) => p.poolId === pool.id).length : 0)
const batchOf = (year: number, pools: PoolInfo[]) => pools.find((p) => p.savedFrom === year)

/** The name a batch saved from a year gets. It's stored, so it's the same whatever language the user has. */
const AUTOMATIC_NAME = /^Från (\d{4}(?:\/\d{2})?)$/

/** A batch's own name as it's shown: the automatic one in the user's language, and what they've typed as it is. */
export function shownLabel(copy: Copy, { label, savedFrom }: Pick<PoolInfo, "label" | "savedFrom">): string | null {
  const year = savedFrom ? label?.match(AUTOMATIC_NAME)?.[1] : undefined
  return year ? copy.settings.fromYear(year) : label
}

/** What a batch saved from a year is called, and when it can be used. */
export function yearBatch(year: number, accrual: Accrual) {
  return {
    label: `Från ${yearTitle(year, "accrual", accrual)}`,
    accrualDate: windowOfYear(year + 1, accrual).start,
    expiryDate: windowOfYear(year + MAX_YEARS, accrual).end,
  }
}

/** Whole normal days that haven't been used in the year, saved or not. */
export function roomIn(year: number, { pools, planned, settings }: Pick<SaveContext, "pools" | "planned" | "settings">): number {
  const normal = pools.find((p) => p.poolType === "normal")
  const taken = planned.filter((p) => p.poolType === "normal" && yearOf(p.date, accrualOf({ settings })) === year).length
  return Math.max(0, Math.floor((normal ? daysInYear(normal.total, normal.annual ?? [], year) : 0) - taken))
}

export function savedYear(year: number, ctx: SaveContext): SavedYear {
  const { pools, planned, settings } = ctx
  const accrual = accrualOf(ctx)
  const { start, end } = windowOfYear(year, accrual)
  const uses = (kind: PlannedEntry["poolType"]) => planned.some((p) => p.poolType === kind && p.date >= start && p.date <= end)
  const batch = batchOf(year, pools)
  const decided = batch !== undefined && !batch.followsYear
  const next = yearBatch(year, accrual).accrualDate
  const maybeAdded = (p: PoolInfo) =>
    p.poolType === "stored" && (p.savedFrom ?? null) === null && p.accrualDate >= addMonths(next, -ASK_MONTHS) && p.accrualDate < addMonths(next, ASK_MONTHS)

  const blocked = (): SavedYear["blocked"] => {
    if (!settings.autoSave) return "off"
    if (!uses("normal")) return "nothing-planned"
    if (uses("stored")) return "saved-used"
    if (decided) return "decided"
    if (end < AUTO_SAVE_SINCE) return "too-old"
    return pools.some(maybeAdded) ? "ask" : null
  }
  const normal = pools.find((p) => p.poolType === "normal")
  const limit = settings.autoSaveLimit ?? lawLimit(normal ? daysInYear(normal.total, normal.annual ?? [], year) : 0)
  return { year, days: decided ? batch.total : Math.min(limit, roomIn(year, ctx)), blocked: blocked() }
}

/**
 * The number the dialog for saving by hand starts at. The banner warns about the days that aren't saved, so from there
 * it's every day that is left. From the list it's the number that is saved now.
 */
export function startDays(year: number, from: "banner" | "list", ctx: SaveContext): number {
  const room = roomIn(year, ctx)
  const batch = batchOf(year, ctx.pools)
  const wanted = from === "banner" ? room : batch?.total || savedYear(year, ctx).days || 1
  return Math.max(usedFrom(batch, ctx.planned), Math.min(wanted, room))
}

/** What a batch that follows its year has in all. Days planned from it are never taken away. */
const followingTotal = (saved: SavedYear, used: number) => Math.max(used, saved.blocked ? 0 : saved.days)

/** The years that may be saved from: this one, and those that have ended since the release. */
function yearsToSave(ctx: Pick<SaveContext, "settings" | "todayKey">): number[] {
  const first = yearOf(AUTO_SAVE_SINCE, accrualOf(ctx))
  return Array.from({ length: Math.max(0, yearOf(ctx.todayKey, accrualOf(ctx)) - first + 1) }, (_, i) => first + i)
}

/** Works out the batches that follow their year, and adds those that have no row yet. */
export function withYearBatches(pools: PoolInfo[], rest: Omit<SaveContext, "pools">): PoolInfo[] {
  const ctx = { ...rest, pools }
  const accrual = accrualOf(ctx)
  const known = pools.map((p): PoolInfo =>
    p.followsYear && p.savedFrom
      ? { ...p, ...yearBatch(p.savedFrom, accrual), total: followingTotal(savedYear(p.savedFrom, ctx), usedFrom(p, ctx.planned)) }
      : p,
  )
  const added = yearsToSave(ctx).flatMap((year): PoolInfo[] => {
    const total = batchOf(year, pools) ? 0 : followingTotal(savedYear(year, ctx), 0)
    const batch = yearBatch(year, accrual)
    if (total === 0 || batch.expiryDate < ctx.todayKey) return []
    return [{ id: yearBatchId(year), poolType: "stored", ...batch, total, savedFrom: year, followsYear: true }]
  })
  return [...known, ...added]
}

/**
 * The batches of ended years that still follow, with the number they are to be fixed at. Done before settings are
 * saved, so that the `next` settings never change what was saved from an old year.
 */
export function toSettle(ctx: SaveContext, next: SaveContext["settings"] = ctx.settings): Array<{ poolId: string; year: number; days: number }> {
  return yearsToSave(ctx).flatMap((year) => {
    const batch = batchOf(year, ctx.pools)
    const saved = savedYear(year, ctx)
    if (year === yearOf(ctx.todayKey, accrualOf(ctx)) || (batch && !batch.followsYear)) return []
    // The question stays until it's answered.
    if (saved.blocked === "ask" && saved.days > 0) return []
    const days = followingTotal(saved, usedFrom(batch, ctx.planned))
    if (!batch && yearBatch(year, accrualOf(ctx)).expiryDate < ctx.todayKey) return []
    // 0 only has to be remembered when the new settings would give the year days.
    const later = savedYear(year, { ...ctx, settings: next })
    if (days === 0 && (later.days === 0 || (later.blocked !== null && later.blocked !== "ask"))) return []
    return [{ poolId: batch?.id ?? yearBatchId(year), year, days }]
  })
}

export type Leftover = { days: number; expiryDate: string | null; follows: boolean }

/** What stands in the way of saving a number of days by hand, or null. `wanted` null means that nothing was decided. */
export function checkLeftover(copy: Copy, year: number, wanted: Leftover | null, ctx: SaveContext): string | null {
  const accrual = accrualOf(ctx)
  if (year > yearOf(ctx.todayKey, accrual)) return copy.errors.notStarted
  const used = usedFrom(batchOf(year, ctx.pools), ctx.planned)
  if ((wanted?.days ?? 0) < used && !wanted?.follows) return copy.saveDays.alreadyPlanned(used)
  if (!wanted || wanted.follows) return null
  const room = roomIn(year, ctx)
  if (wanted.days > room) return copy.errors.onlyLeft(room, yearTitle(year, "accrual", accrual))
  const { accrualDate } = yearBatch(year, accrual)
  return wanted.expiryDate !== null && wanted.expiryDate < accrualDate ? copy.errors.usableFrom(accrualDate) : null
}

/** What is said about saved days beside a vacation year. */
export type SavedLine =
  | { year: number; days: number; kind: "to-next" | "from-last" }
  /** `planned` days from the year are already used, so they are saved whatever the answer is. */
  | { year: number; days: number; planned: number; kind: "ask" }

/** For the vacation year on screen and what came with it from the one before. `ctx.pools` has the batches without a row. */
export function savedLines(shown: number, ctx: SaveContext): SavedLine[] {
  const ledger = createLedger(ctx.pools, ctx.planned, accrualOf(ctx))
  return [shown - 1, shown].flatMap((year): SavedLine[] => {
    if (year > yearOf(ctx.todayKey, accrualOf(ctx))) return []
    const { days, blocked } = savedYear(year, ctx)
    const batch = batchOf(year, ctx.pools)
    const used = usedFrom(batch, ctx.planned)
    if (blocked === "ask" && days > used) return [{ year, days, planned: used, kind: "ask" }]
    if (!batch || batch.total === 0) return []
    if (year === shown) return [{ year, days: batch.total, kind: "to-next" }]
    return batch.followsYear && ledger.left(batch, ctx.todayKey) >= 1 ? [{ year, days: batch.total, kind: "from-last" }] : []
  })
}
