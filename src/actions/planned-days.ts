"use server"

import { requireUser } from "@/lib/auth/session"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction, type Tx } from "@/lib/db-tx"
import { eachDay } from "@/lib/date-key"
import { createDayClassifier } from "@/lib/day-calendar"
import type { PoolType } from "@/lib/day-map"
import { getHolidaysForRange } from "@/lib/holidays"
import { assignDays, inclusiveDayCount, MAX_RANGE_DAYS, PLAN_ORDER, type PoolInfo } from "@/lib/pool-rules"
import { parseDate, parseLabel, parseRestore, parseVacationDays, POOL_TYPES } from "@/lib/validation"
import { resolveVacationEdit, type Restore, type VacationDay } from "@/lib/vacation-edit"
import { ensureYearBatches, lockVacationState, readMarks } from "@/lib/vacation-state"

export interface PlanRangeInput {
  from: string
  to: string
  /** The kinds that may be used. The server decides the order and the exact batch. */
  poolTypes: PoolType[]
  label: string | null
}

const GENERIC_ERROR = "Något gick fel. Försök igen om en stund."
const NO_PROFILE = "Slutför uppsättningen av din semester först."

/** Saves the days. A batch that has no row yet gets one first. */
async function writeDays(tx: Tx, userId: string, pools: PoolInfo[], days: Array<{ date: string; poolId: string; label: string | null }>) {
  if (days.length === 0) return
  const ids = await ensureYearBatches(tx.query, userId, pools, days.map((d) => d.poolId))
  await tx.query(
    `INSERT INTO planned_days (user_id, pool_id, date, label)
     SELECT $1, t.pool_id, t.date, t.label FROM unnest($2::uuid[], $3::date[], $4::text[]) AS t(pool_id, date, label)
     ON CONFLICT (user_id, date) DO UPDATE SET pool_id = EXCLUDED.pool_id, label = EXCLUDED.label`,
    [userId, days.map((d) => ids.get(d.poolId) ?? d.poolId), days.map((d) => d.date), days.map((d) => d.label)],
  )
}

/** Plans every workday in the range that isn't planned yet. Returns the new days, so that they can be undone. */
export async function planRangeAction(input: PlanRangeInput): Promise<{ ok: true; days: VacationDay[] } | { error: string }> {
  const { id: userId } = await requireUser()

  const from = parseDate(input?.from, "Första dagen")
  if (!from.ok) return { error: from.error }
  const to = parseDate(input.to, "Sista dagen")
  if (!to.ok) return { error: to.error }
  if (to.value < from.value) return { error: "Första dagen måste vara före den sista." }
  if (inclusiveDayCount(from.value, to.value) > MAX_RANGE_DAYS) return { error: `Ledigheten får vara högst ${MAX_RANGE_DAYS} dagar.` }
  const label = parseLabel(input.label)
  if (!label.ok) return { error: label.error }
  if (!Array.isArray(input.poolTypes) || input.poolTypes.length === 0 || !input.poolTypes.every((t) => POOL_TYPES.includes(t))) {
    return { error: "Välj minst en typ av dagar." }
  }
  const poolTypes = PLAN_ORDER.filter((t) => input.poolTypes.includes(t))

  try {
    // Holidays decide which days cost something. Fetched before the transaction (network) and never guessed.
    const { holidays, failedYears } = await getHolidaysForRange(from.value, to.value)
    if (failedYears.length > 0) return { error: "Kunde inte hämta röda dagar just nu. Försök igen om en stund." }

    return await withTransaction(async (tx) => {
      const state = await lockVacationState(tx.query, userId)
      if (!state) return { error: NO_PROFILE }
      const { settings, pools, planned } = state
      const classify = createDayClassifier(settings, holidays, await readMarks(tx.query, userId, from.value, to.value))

      const taken = new Set(planned.map((p) => p.date))
      const workdays = eachDay(from.value, to.value).filter((d) => classify(d).cost > 0)
      if (workdays.length === 0) return { error: "Du är redan ledig då." }
      const dates = workdays.filter((d) => !taken.has(d))
      if (dates.length === 0) return { error: "De här dagarna är redan planerade." }

      const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
      const { assignments, missing } = assignDays(dates.map((date) => ({ date, poolTypes })), pools, planned, accrual)
      if (missing.length > 0) return { error: `Dagarna räcker till ${assignments.length} av ${dates.length}. Välj en kortare period.` }

      await writeDays(tx, userId, pools, assignments.map((a) => ({ ...a, label: label.value })))
      return { ok: true as const, days: assignments.map((a) => ({ date: a.date, poolType: a.poolType, label: label.value })) }
    })
  } catch (e) {
    reportServerError("planRangeAction", e)
    return { error: GENERIC_ERROR }
  }
}

/**
 * Saves a whole edit of one vacation in one transaction, or nothing. `expected` is how it looked when the user
 * started; if it has changed since, nothing is saved. Deleting is an empty `next`. Undoing swaps the two and sends
 * back `restore`, so that the days get the places they had.
 */
export async function saveVacationAction(
  input: { expected: VacationDay[]; next: VacationDay[]; restore?: Restore[] },
): Promise<{ ok: true; restore: Restore[] } | { error: string }> {
  const { id: userId } = await requireUser()

  const expected = parseVacationDays(input?.expected)
  if (!expected.ok) return { error: expected.error }
  const next = parseVacationDays(input.next)
  if (!next.ok) return { error: next.error }
  const restore = parseRestore(input.restore)
  if (!restore.ok) return { error: restore.error }

  try {
    return await withTransaction(async (tx) => {
      const state = await lockVacationState(tx.query, userId)
      if (!state) return { error: NO_PROFILE }
      const { settings, pools, planned } = state
      const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
      const result = resolveVacationEdit({ planned, expected: expected.value, next: next.value, pools, accrual, restore: restore.value })
      if (!result.ok) return { error: result.error }

      if (result.remove.length > 0) {
        await tx.query(`DELETE FROM planned_days WHERE user_id = $1 AND date = ANY($2::date[])`, [userId, result.remove])
      }
      await writeDays(tx, userId, pools, result.write)
      return { ok: true as const, restore: result.restore }
    })
  } catch (e) {
    reportServerError("saveVacationAction", e)
    return { error: GENERIC_ERROR }
  }
}
