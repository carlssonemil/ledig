"use server"

import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { withTransaction } from "@/lib/db-tx"
import { reportServerError } from "@/lib/monitoring/server"
import { checkLeftover, yearBatch, yearBatchId, type Leftover } from "@/lib/saved-days"
import { todayStockholm } from "@/lib/stockholm"
import { parseLeftover } from "@/lib/validation"
import { lockVacationState, writeYearBatch } from "@/lib/vacation-state"

/**
 * Decides by hand how many normal days are saved from a vacation year. Undoing is the same call with `previous`: null
 * when nothing had been decided.
 */
export async function saveLeftoverAction(input: { year: number; to: Leftover | null }): Promise<{ ok: true; previous: Leftover | null } | { error: string }> {
  const { id: userId } = await requireUser()
  const copy = await getCopy()

  const parsed = parseLeftover(input)
  if (!parsed.ok) return { error: parsed.error(copy) }
  const { year, to } = parsed.value

  try {
    return await withTransaction(async ({ query }) => {
      const state = await lockVacationState(query, userId)
      if (!state) return { error: copy.errors.notSetUp }
      const { settings, pools } = state
      const problem = checkLeftover(copy, year, to, { ...state, todayKey: todayStockholm() })
      if (problem) return { error: problem }

      const batch = pools.find((p) => p.savedFrom === year && p.id !== yearBatchId(year))
      if (to) {
        const made = yearBatch(year, { month: settings.accrualMonth, day: settings.accrualDay })
        await writeYearBatch(query, userId, { ...made, label: batch?.label ?? made.label, total: to.days, expiryDate: to.expiryDate, savedFrom: year, followsYear: to.follows })
      } else if (batch) {
        await query(`DELETE FROM vacation_day_pools WHERE id = $1::uuid AND user_id = $2`, [batch.id, userId])
      }
      return { ok: true as const, previous: batch ? { days: batch.total, expiryDate: batch.expiryDate, follows: batch.followsYear === true } : null }
    })
  } catch (e) {
    reportServerError("saveLeftoverAction", e)
    return { error: copy.errors.later }
  }
}
