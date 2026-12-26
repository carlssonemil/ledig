import { daysInYear, type AnnualDays } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import type { HalfDayRule } from "@/lib/holidays"
import { UNNAMED } from "@/lib/planning-view"
import { mostPlanned, type PoolInfo } from "@/lib/pool-rules"
import { countDays, joinSwedish, KIND_WORDS } from "@/lib/year-copy"

/** A batch of saved or extra days as edited in settings and setup. */
export type BatchDraft = {
  /** null for a batch that isn't saved yet. */
  id: string | null
  poolType: "stored" | "extra"
  label: string | null
  dayCount: number
  expiryDate: string | null
}

/** Far more than anyone needs. Keeps one account from filling the database. */
export const MAX_BATCHES = 50

export type SettingsInput = {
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

export type CurrentSettings = { pools: PoolInfo[]; planned: readonly PlannedEntry[] }
export type SettingsProblem = { batchId?: string; error: string }

export const batchName = (b: Pick<PoolInfo, "label" | "poolType">) => b.label?.trim() || KIND_WORDS[b.poolType].title

/** The lowest number that can be saved for a row: what is planned, or today's number if it is already below that. */
export function lowestDays(input: Pick<SettingsInput, "annual" | "accrualMonth" | "accrualDay">, index: number, current: CurrentSettings): number {
  const { fromYear } = input.annual[index]
  const dates = current.planned.filter((p) => p.poolType === "normal").map((p) => p.date)
  const planned = mostPlanned(dates, { month: input.accrualMonth, day: input.accrualDay }, fromYear, index === input.annual.length - 1)
  const normal = current.pools.find((p) => p.poolType === "normal")
  return normal ? Math.min(planned, daysInYear(normal.total, normal.annual ?? [], fromYear)) : planned
}

/** The first thing standing in the way of saving, or null. Used in the dialog and again on the server. */
export function checkSettings(input: SettingsInput, current: CurrentSettings): SettingsProblem | null {
  for (const [i, { days }] of input.annual.entries()) {
    const lowest = lowestDays(input, i, current)
    if (days < lowest) return { error: `Du har redan planerat ${lowest} av dem.` }
  }

  const saved = current.pools.filter((p) => p.poolType !== "normal")
  const kept = saved.filter((p) => !input.removed.includes(p.id)).length
  const added = input.batches.filter((b) => b.id === null).length
  if (added > 0 && kept + added > MAX_BATCHES) return { error: `Du kan ha högst ${MAX_BATCHES} omgångar sparade och extra dagar.` }
  for (const b of input.batches) {
    const pool = saved.find((p) => p.id === b.id)
    if (b.id !== null && (!pool || pool.poolType !== b.poolType)) return { error: "Dagarna hittades inte. Ladda om sidan." }
    if (!Number.isInteger(b.dayCount) && b.dayCount !== pool?.total) return { ...(pool && { batchId: pool.id }), error: "Ange hela dagar." }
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
    if (wanted && wanted.dayCount < days.length && wanted.dayCount < pool.total) {
      return { batchId: pool.id, error: `Du har redan planerat ${countDays(days.length)} från den här.` }
    }
  }
  return null
}
