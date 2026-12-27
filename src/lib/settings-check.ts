import { daysInYear, mergeAnnual, type AnnualDays } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import type { HalfDayRule } from "@/lib/holidays"
import { UNNAMED } from "@/lib/planning-view"
import { mostPlanned, type PoolInfo } from "@/lib/pool-rules"
import { roomIn, toSettle, yearBatchId, type SaveContext } from "@/lib/saved-days"
import type { SaveRules } from "@/lib/settings-row"
import { countDays, joinSwedish, KIND_WORDS, yearTitle } from "@/lib/year-copy"

/** A batch of saved or extra days as edited in settings and setup. */
export type BatchDraft = {
  /** null for a batch that isn't saved yet. */
  id: string | null
  poolType: "stored" | "extra"
  label: string | null
  dayCount: number
  expiryDate: string | null
  /** Saved automatically and not changed: the number follows the year it comes from, and nothing here is saved. */
  follows: boolean
}

/** Far more than anyone needs. Keeps one account from filling the database. */
export const MAX_BATCHES = 50

export type SettingsInput = SaveRules & {
  /** Two or three vacation years in a row. The last number also applies to all later years. */
  annual: AnnualDays[]
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
  batches: BatchDraft[]
  /** Ids of the batches the user removed. A batch in neither list was added somewhere else and is left alone. */
  removed: string[]
}
type YearsInput = Pick<SettingsInput, "annual" | "accrualMonth" | "accrualDay" | "batches" | "removed">

export type CurrentSettings = {
  pools: PoolInfo[]
  planned: readonly PlannedEntry[]
  /** As they are saved. Missing in setup. */
  settings?: SaveContext["settings"]
}
export type SettingsProblem = { batchId?: string; error: string }

export const batchName = (b: Pick<PoolInfo, "label" | "poolType">) => b.label?.trim() || KIND_WORDS[b.poolType].title

/** A batch without a row may have got one since the dialog opened: the year tells which. */
export function resolveYearIds<T extends Pick<SettingsInput, "batches" | "removed">>(input: T, pools: PoolInfo[]): T {
  const real = new Map(pools.flatMap((p) => (p.savedFrom ? [[yearBatchId(p.savedFrom), p.id]] : [])))
  const idOf = (id: string) => real.get(id) ?? id
  return { ...input, batches: input.batches.map((b) => ({ ...b, id: b.id && idOf(b.id) })), removed: input.removed.map(idOf) }
}

/** The pools with the days per year as they are in the draft. */
export const withDraftYears = (pools: PoolInfo[], annual: AnnualDays[]): PoolInfo[] =>
  pools.map((p) => (p.poolType === "normal" ? { ...p, annual: mergeAnnual(p.total, p.annual ?? [], annual) } : p))

/**
 * What was saved from years that have ended, to be fixed before the new settings are written. It's worked out with the
 * old settings, but with the draft's days per year: correcting an old year's number is the reason to change it. Saved
 * days that are added at the same time may be the same days, so then the year is left open and Ledig asks.
 */
export function settledYears(input: SettingsInput, { pools, planned, settings }: Required<CurrentSettings>, todayKey: string) {
  const added = input.batches.flatMap((b, i): PoolInfo[] =>
    b.id === null ? [{ id: `new:${i}`, poolType: b.poolType, label: b.label, total: b.dayCount, accrualDate: todayKey, expiryDate: b.expiryDate }] : [],
  )
  return toSettle({ pools: [...withDraftYears(pools, input.annual), ...added], planned, settings, todayKey }, input)
}

/** The days each year gives to a batch. One that follows its year only holds on to those that are planned. */
function savedPerYear(input: YearsInput, { pools, planned }: CurrentSettings): Map<number, number> {
  return new Map(
    pools.flatMap((p): Array<[number, number]> => {
      if (!p.savedFrom || input.removed.includes(p.id)) return []
      const draft = input.batches.find((b) => b.id === p.id)
      if (draft ? !draft.follows : !p.followsYear) return [[p.savedFrom, draft?.dayCount ?? p.total]]
      return [[p.savedFrom, planned.filter((d) => d.poolId === p.id).length]]
    }),
  )
}

function lowest(input: YearsInput, index: number, current: CurrentSettings, saved?: ReadonlyMap<number, number>): number {
  const { fromYear } = input.annual[index]
  const dates = current.planned.filter((p) => p.poolType === "normal").map((p) => p.date)
  const taken = mostPlanned(dates, { month: input.accrualMonth, day: input.accrualDay }, fromYear, index === input.annual.length - 1, saved)
  const normal = current.pools.find((p) => p.poolType === "normal")
  return normal ? Math.min(taken, daysInYear(normal.total, normal.annual ?? [], fromYear)) : taken
}

/** The lowest number that can be saved for a row: what is planned and saved, or today's number if it is already below that. */
export const lowestDays = (input: YearsInput, index: number, current: CurrentSettings): number =>
  lowest(input, index, current, savedPerYear(input, current))

/** Why a row can't be lowered any further. */
export function lowestNote(input: YearsInput, index: number, current: CurrentSettings): string {
  const days = lowestDays(input, index, current)
  return `Du har redan planerat ${lowest(input, index, current) < days ? "eller sparat " : ""}${days} av dem.`
}

/** The first thing standing in the way of saving, or null. Used in the dialog and again on the server. */
export function checkSettings(input: SettingsInput, current: CurrentSettings): SettingsProblem | null {
  const saved = current.pools.filter((p) => p.poolType !== "normal")
  const kept = saved.filter((p) => !input.removed.includes(p.id)).length
  const added = input.batches.filter((b) => b.id === null).length
  if (added > 0 && kept + added > MAX_BATCHES) return { error: `Du kan ha högst ${MAX_BATCHES} omgångar sparade och extra dagar.` }

  const settings = { accrualMonth: input.accrualMonth, accrualDay: input.accrualDay, autoSave: input.autoSave, autoSaveLimit: input.autoSaveLimit }
  const pools = withDraftYears(current.pools, input.annual)
  for (const b of input.batches) {
    if (b.follows) continue
    const pool = saved.find((p) => p.id === b.id)
    if (b.id !== null && (!pool || pool.poolType !== b.poolType)) return { error: "Dagarna hittades inte. Ladda om sidan." }
    if (!Number.isInteger(b.dayCount) && b.dayCount !== pool?.total) return { ...(pool && { batchId: pool.id }), error: "Ange hela dagar." }
    if (!pool?.savedFrom || b.dayCount <= pool.total) continue
    const room = roomIn(pool.savedFrom, { pools, planned: current.planned, settings })
    if (b.dayCount > room) {
      const year = yearTitle(pool.savedFrom, "accrual", { month: input.accrualMonth, day: input.accrualDay })
      return { batchId: pool.id, error: `Du har bara ${countDays(room)} kvar ${year}.` }
    }
  }
  for (const pool of saved) {
    const days = current.planned.filter((p) => p.poolId === pool.id)
    const wanted = input.batches.find((b) => b.id === pool.id)
    if (input.removed.includes(pool.id) && days.length > 0) {
      const names = [...new Set(days.map((d) => d.label ?? UNNAMED))]
      return {
        batchId: pool.id,
        error: `${batchName(pool)} kan inte tas bort. ${countDays(days.length)} är ${days.length === 1 ? "planerad" : "planerade"} i ${joinSwedish(names)}.`,
      }
    }
    if (wanted && !wanted.follows && wanted.dayCount < days.length && wanted.dayCount < pool.total) {
      return { batchId: pool.id, error: `Du har redan planerat ${countDays(days.length)} från den här.` }
    }
  }

  for (const [i, { days }] of input.annual.entries()) {
    if (days < lowestDays(input, i, current)) return { error: lowestNote(input, i, current) }
  }
  return null
}
