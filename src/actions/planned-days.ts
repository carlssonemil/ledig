"use server"

import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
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
  const copy = await getCopy()
  const { errors } = copy

  const from = parseDate(input?.from, "firstDay")
  if (!from.ok) return { error: from.error(copy) }
  const to = parseDate(input.to, "lastDay")
  if (!to.ok) return { error: to.error(copy) }
  if (to.value < from.value) return { error: errors.order }
  if (inclusiveDayCount(from.value, to.value) > MAX_RANGE_DAYS) return { error: errors.longVacation(MAX_RANGE_DAYS) }
  const label = parseLabel(input.label)
  if (!label.ok) return { error: label.error(copy) }
  if (!Array.isArray(input.poolTypes) || input.poolTypes.length === 0 || !input.poolTypes.every((t) => POOL_TYPES.includes(t))) {
    return { error: errors.noKinds }
  }
  const poolTypes = PLAN_ORDER.filter((t) => input.poolTypes.includes(t))

  try {
    // Holidays decide which days cost something. Fetched before the transaction (network) and never guessed.
    const { holidays, failedYears } = await getHolidaysForRange(from.value, to.value)
    if (failedYears.length > 0) return { error: errors.noHolidays }

    return await withTransaction(async (tx) => {
      const state = await lockVacationState(tx.query, userId)
      if (!state) return { error: errors.notSetUp }
      const { settings, pools, planned } = state
      const classify = createDayClassifier(settings, holidays, await readMarks(tx.query, userId, from.value, to.value))

      const taken = new Set(planned.map((p) => p.date))
      const workdays = eachDay(from.value, to.value).filter((d) => classify(d).cost > 0)
      if (workdays.length === 0) return { error: copy.plan.alreadyOff }
      const dates = workdays.filter((d) => !taken.has(d))
      if (dates.length === 0) return { error: copy.plan.alreadyPlanned }

      const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
      const { assignments, missing } = assignDays(dates.map((date) => ({ date, poolTypes })), pools, planned, accrual)
      if (missing.length > 0) return { error: errors.enoughFor(assignments.length, dates.length) }

      await writeDays(tx, userId, pools, assignments.map((a) => ({ ...a, label: label.value })))
      return { ok: true as const, days: assignments.map((a) => ({ date: a.date, poolType: a.poolType, label: label.value })) }
    })
  } catch (e) {
    reportServerError("planRangeAction", e)
    return { error: errors.later }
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
  const copy = await getCopy()

  const expected = parseVacationDays(input?.expected)
  if (!expected.ok) return { error: expected.error(copy) }
  const next = parseVacationDays(input.next)
  if (!next.ok) return { error: next.error(copy) }
  const restore = parseRestore(input.restore)
  if (!restore.ok) return { error: restore.error(copy) }

  try {
    return await withTransaction(async (tx) => {
      const state = await lockVacationState(tx.query, userId)
      if (!state) return { error: copy.errors.notSetUp }
      const { settings, pools, planned } = state
      const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
      const result = resolveVacationEdit({ planned, expected: expected.value, next: next.value, pools, accrual, restore: restore.value })
      if (!result.ok) return { error: copy.errors[result.reason] }

      if (result.remove.length > 0) {
        await tx.query(`DELETE FROM planned_days WHERE user_id = $1 AND date = ANY($2::date[])`, [userId, result.remove])
      }
      await writeDays(tx, userId, pools, result.write)
      return { ok: true as const, restore: result.restore }
    })
  } catch (e) {
    reportServerError("saveVacationAction", e)
    return { error: copy.errors.later }
  }
}
