"use server"

import { auth } from "@/lib/auth/server"
import { withTransaction } from "@/lib/db-tx"
import { checkSettings, type SettingsInput, type SettingsProblem } from "@/lib/settings-check"
import { halfDayColumns } from "@/lib/settings-row"
import { todayStockholm } from "@/lib/stockholm"
import { parseSettingsInput } from "@/lib/validation"
import { lockVacationState } from "@/lib/vacation-state"
import { redirect } from "next/navigation"

/** Saves all settings and batches at once, or nothing. `batchId` tells which batch a problem is about. */
export async function saveSettingsAction(input: SettingsInput): Promise<{ ok: true } | SettingsProblem> {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")
  const userId = session.user.id

  const parsed = parseSettingsInput(input)
  if (!parsed.ok) return { error: parsed.error }
  const s = parsed.value
  const today = todayStockholm()

  try {
    return await withTransaction(async ({ query }) => {
      const state = await lockVacationState(query, userId)
      if (!state) return { error: "Inställningarna hittades inte." }
      const problem = checkSettings(s, { annualDays: state.settings.annualDays, pools: state.pools, planned: state.planned }, today)
      if (problem) return problem

      const [halfEnabled, halfRule] = halfDayColumns(s.halfDayRule)
      await query(
        `UPDATE user_settings SET
           annual_days = $2, accrual_day = $3, accrual_month = $4, working_days = $5,
           half_days_enabled = $6, half_day_rule_description = $7, eves_are_full_days_off = $8
         WHERE user_id = $1`,
        [userId, s.annualDays, s.accrualDay, s.accrualMonth, s.workingDays, halfEnabled, halfRule, s.evesAreFullDaysOff],
      )
      await query(`UPDATE vacation_day_pools SET day_count = $2 WHERE user_id = $1 AND pool_type = 'normal'`, [userId, s.annualDays])

      const kept = s.batches.flatMap((b) => (b.id ? [b.id] : []))
      await query(
        `DELETE FROM vacation_day_pools WHERE user_id = $1 AND pool_type IN ('stored', 'extra') AND NOT (id = ANY($2::uuid[]))`,
        [userId, kept],
      )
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
    console.error("saveSettingsAction failed", e)
    return { error: "Något gick fel när inställningarna skulle sparas. Försök igen." }
  }
}
