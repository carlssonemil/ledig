import type { PlannedEntry } from "@/lib/day-calendar"
import type { HalfDayRule } from "@/lib/holidays"
import { UNNAMED } from "@/lib/planning-view"
import { lowestAnnualDays, type PoolInfo } from "@/lib/pool-rules"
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
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
  batches: BatchDraft[]
  /** Ids of the batches the user removed. A batch in neither list was added somewhere else and is left alone. */
  removed: string[]
}

export type CurrentSettings = { annualDays: number; pools: PoolInfo[]; planned: readonly PlannedEntry[] }
export type SettingsProblem = { batchId?: string; error: string }

export const batchName = (b: Pick<PoolInfo, "label" | "poolType">) => b.label?.trim() || KIND_WORDS[b.poolType].title

/** The lowest number of yearly days that can be saved: what is planned, or today's number if it is already below that. */
export function lowestAllowedAnnualDays(
  start: Pick<SettingsInput, "accrualMonth" | "accrualDay">,
  current: CurrentSettings,
  todayKey: string,
): number {
  const dates = current.planned.filter((p) => p.poolType === "normal").map((p) => p.date)
  return Math.min(current.annualDays, lowestAnnualDays(dates, { month: start.accrualMonth, day: start.accrualDay }, todayKey))
}

/** The first thing standing in the way of saving, or null. Used in the dialog and again on the server. */
export function checkSettings(input: SettingsInput, current: CurrentSettings, todayKey: string): SettingsProblem | null {
  const lowest = lowestAllowedAnnualDays(input, current, todayKey)
  if (input.annualDays < lowest) return { error: `Du har redan planerat ${lowest} av dem.` }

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
