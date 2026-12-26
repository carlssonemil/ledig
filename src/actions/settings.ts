"use server"

import { mergeAnnual } from "@/lib/annual-days"
import { requireUser } from "@/lib/auth/session"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import { checkSettings, type SettingsInput, type SettingsProblem } from "@/lib/settings-check"
import { halfDayColumns } from "@/lib/settings-row"
import { todayStockholm } from "@/lib/stockholm"
import { parseSettingsInput } from "@/lib/validation"
import { lockVacationState, writeAnnualDays } from "@/lib/vacation-state"

/** Saves all settings and batches at once, or nothing. `batchId` tells which batch a problem is about. */
export async function saveSettingsAction(input: SettingsInput): Promise<{ ok: true } | SettingsProblem> {
  const { id: userId } = await requireUser()

  const today = todayStockholm()
  const parsed = parseSettingsInput(input, today)
  if (!parsed.ok) return { error: parsed.error }
  const s = parsed.value

  try {
    return await withTransaction(async ({ query }) => {
      const state = await lockVacationState(query, userId)
      if (!state) return { error: "Inställningarna hittades inte." }
      const problem = checkSettings(s, state)
      if (problem) return problem

      const [halfEnabled, halfRule] = halfDayColumns(s.halfDayRule)
      await query(
        `UPDATE user_settings SET
           accrual_day = $2, accrual_month = $3, working_days = $4,
           half_days_enabled = $5, half_day_rule_description = $6, eves_are_full_days_off = $7
         WHERE user_id = $1`,
        [userId, s.accrualDay, s.accrualMonth, s.workingDays, halfEnabled, halfRule, s.evesAreFullDaysOff],
      )
      // annual_days in user_settings stays: it's the number for the years before the first row.
      const saved = state.pools.find((p) => p.poolType === "normal")?.annual ?? []
      await writeAnnualDays(query, userId, mergeAnnual(state.settings.annualDays, saved, s.annual))

      await query(`DELETE FROM vacation_day_pools WHERE user_id = $1 AND pool_type IN ('stored', 'extra') AND id = ANY($2::uuid[])`, [userId, s.removed])
      for (const b of s.batches) {
        if (b.id) {
          await query(
            `UPDATE vacation_day_pools SET day_count = $3, label = $4, expiry_date = $5::date
             WHERE id = $1::uuid AND user_id = $2 AND pool_type IN ('stored', 'extra')`,
            [b.id, userId, b.dayCount, b.label, b.expiryDate],
          )
        } else {
          await query(
            `INSERT INTO vacation_day_pools (user_id, pool_type, label, day_count, accrual_date, expiry_date)
             VALUES ($1, $2::pool_type, $3, $4, $5::date, $6::date)`,
            [userId, b.poolType, b.label, b.dayCount, today, b.expiryDate],
          )
        }
      }
      return { ok: true as const }
    })
  } catch (e) {
    reportServerError("saveSettingsAction", e)
    return { error: "Något gick fel när inställningarna skulle sparas. Försök igen." }
  }
}
