"use server"

import { auth } from "@/lib/auth/server"
import { withTransaction } from "@/lib/db-tx"
import { getHolidays } from "@/lib/holidays"
import { accrualWindowForDate } from "@/lib/planning-utils"
import { currentYearStockholm, todayStockholm } from "@/lib/stockholm"
import { parseBatch, parseSettingsFields, type ParsedBatch } from "@/lib/validation"
import { redirect } from "next/navigation"

export interface BatchItem {
  label: string
  count: number
  expiryDate: string
}

export interface OnboardingData {
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: "before_all" | "before_select" | "manual"
  evesAreFullDaysOff: boolean
  storedBatches: BatchItem[]
  extraBatches: BatchItem[]
}

const SAVE_ERROR = "Det gick inte att spara dina inställningar. Försök igen."

function parseBatches(items: unknown, kind: "stored" | "extra"): { error: string } | { batches: ParsedBatch[] } {
  if (!Array.isArray(items) || items.length > 50) return { error: "Ogiltiga dagar att spara." }
  const batches: ParsedBatch[] = []
  for (const item of items) {
    const r = parseBatch(item ?? {}, kind)
    if (!r.ok) return { error: r.error }
    batches.push(r.value)
  }
  return { batches }
}

/** Saves the onboarding answers atomically. Redirects to /planning on success; returns `{ error }` otherwise. */
export async function saveOnboardingAction(data: OnboardingData): Promise<{ error: string }> {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")
  const userId = session.user.id

  if (!data || typeof data !== "object") return { error: "Ogiltiga inställningar." }
  const fields = parseSettingsFields(data)
  if (!fields.ok) return { error: fields.error }
  const stored = parseBatches(data.storedBatches, "stored")
  if ("error" in stored) return stored
  const extra = parseBatches(data.extraBatches, "extra")
  if ("error" in extra) return extra

  const f = fields.value
  const today = todayStockholm()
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
        [userId, f.annualDays, f.accrualDay, f.accrualMonth, f.workingDays, f.halfDaysEnabled, f.halfDayRule, f.evesAreFullDaysOff],
      )
      if (claimed.length === 0) return

      await tx.query(
        `INSERT INTO vacation_day_pools (user_id, pool_type, day_count, accrual_date)
         VALUES ($1, 'normal', $2, $3::date)
         ON CONFLICT (user_id) WHERE pool_type = 'normal' DO UPDATE SET
           day_count = EXCLUDED.day_count, accrual_date = EXCLUDED.accrual_date`,
        [userId, f.annualDays, accrualDate],
      )

      const rows: Array<[string, ParsedBatch]> = [
        ...stored.batches.map((b): [string, ParsedBatch] => ["stored", b]),
        ...extra.batches.map((b): [string, ParsedBatch] => ["extra", b]),
      ]
      for (const [type, b] of rows) {
        await tx.query(
          `INSERT INTO vacation_day_pools (user_id, pool_type, label, day_count, accrual_date, expiry_date)
           VALUES ($1, $2::pool_type, $3, $4, $5::date, $6::date)`,
          [userId, type, b.label, b.count, today, b.expiryDate],
        )
      }
    })
  } catch (e) {
    console.error("saveOnboardingAction failed", e)
    return { error: SAVE_ERROR }
  }

  try {
    await getHolidays(currentYearStockholm())
  } catch {
    // non-fatal: holidays are fetched on first view
  }

  redirect("/planning")
}
