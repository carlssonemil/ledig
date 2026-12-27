"use server"

import { mergeAnnual } from "@/lib/annual-days"
import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import { getHolidays } from "@/lib/holidays"
import { accrualWindowForDate } from "@/lib/planning-utils"
import { currentYearStockholm, todayStockholm } from "@/lib/stockholm"
import { checkSettings, type SettingsInput } from "@/lib/settings-check"
import { halfDayColumns } from "@/lib/settings-row"
import { parseSettingsInput } from "@/lib/validation"
import { writeAnnualDays } from "@/lib/vacation-state"
import { redirect } from "next/navigation"

/** Saves the onboarding answers atomically. Redirects to /planning on success; returns `{ error }` otherwise. */
export async function saveOnboardingAction(input: SettingsInput): Promise<{ error: string }> {
  const { id: userId } = await requireUser()
  const copy = await getCopy()

  const today = todayStockholm()
  const parsed = parseSettingsInput(input, today)
  if (!parsed.ok) return { error: parsed.error(copy) }
  const f = parsed.value
  const base = f.annual[0].days
  const problem = checkSettings(copy, f, { pools: [], planned: [] })
  if (problem) return { error: problem.error }
  const [halfEnabled, halfRule] = halfDayColumns(f.halfDayRule)
  // The accrual year containing today starts on (month, day), clamped for Feb 29 in non-leap years.
  const accrualDate = accrualWindowForDate(today, f.accrualMonth, f.accrualDay).start

  try {
    await withTransaction(async (tx) => {
      // The conditional upsert makes a repeated/concurrent submit a no-op: only the first one sets the flag.
      const claimed = await tx.query(
        `INSERT INTO user_settings (
           user_id, annual_days, accrual_day, accrual_month, working_days,
           half_days_enabled, half_day_rule_description, eves_are_full_days_off, onboarding_complete
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
         ON CONFLICT (user_id) DO UPDATE SET
           annual_days = EXCLUDED.annual_days,
           accrual_day = EXCLUDED.accrual_day,
           accrual_month = EXCLUDED.accrual_month,
           working_days = EXCLUDED.working_days,
           half_days_enabled = EXCLUDED.half_days_enabled,
           half_day_rule_description = EXCLUDED.half_day_rule_description,
           eves_are_full_days_off = EXCLUDED.eves_are_full_days_off,
           onboarding_complete = true,
           updated_at = now()
         WHERE user_settings.onboarding_complete = false
         RETURNING id`,
        [userId, base, f.accrualDay, f.accrualMonth, f.workingDays, halfEnabled, halfRule, f.evesAreFullDaysOff],
      )
      if (claimed.length === 0) return

      await tx.query(
        `INSERT INTO vacation_day_pools (user_id, pool_type, day_count, accrual_date)
         VALUES ($1, 'normal', $2, $3::date)
         ON CONFLICT (user_id) WHERE pool_type = 'normal' DO UPDATE SET
           day_count = EXCLUDED.day_count, accrual_date = EXCLUDED.accrual_date`,
        [userId, base, accrualDate],
      )
      await writeAnnualDays(tx.query, userId, mergeAnnual(base, [], f.annual))

      for (const b of f.batches) {
        await tx.query(
          `INSERT INTO vacation_day_pools (user_id, pool_type, label, day_count, accrual_date, expiry_date)
           VALUES ($1, $2::pool_type, $3, $4, $5::date, $6::date)`,
          [userId, b.poolType, b.label, b.dayCount, today, b.expiryDate],
        )
      }
    })
  } catch (e) {
    reportServerError("saveOnboardingAction", e)
    return { error: copy.errors.saveSetup }
  }

  try {
    await getHolidays(currentYearStockholm())
  } catch {
    // non-fatal: holidays are fetched on first view
  }

  redirect("/planning")
}
