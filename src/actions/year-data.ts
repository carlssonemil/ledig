"use server"

import { auth } from "@/lib/auth/server"
import { sql } from "@/lib/db"
import type { HalfDayRule } from "@/lib/holidays"
import type { AccrualWindow, PoolBalance } from "@/lib/pool-balance"
import { todayStockholm } from "@/lib/stockholm"
import { loadYearData, type YearData, type YearSettings } from "@/lib/year-data-loader"
import { balanceWindowFor } from "@/lib/year-view"
import { fetchPoolBalance } from "@/lib/pool-balance"
import { parseOneOf, parseYear } from "@/lib/validation"

export type { YearData }

type View = "calendar" | "accrual"
const VIEWS = ["calendar", "accrual"] as const

async function loadSettings(userId: string): Promise<YearSettings | null> {
  const [s] = await sql`
    SELECT working_days, accrual_month, accrual_day, half_days_enabled,
           half_day_rule_description, eves_are_full_days_off
    FROM user_settings
    WHERE user_id = ${userId}
    LIMIT 1
  `
  if (!s) return null
  return {
    accrualMonth: s.accrual_month as number,
    accrualDay: s.accrual_day as number,
    workingDays: s.working_days as number[],
    halfDaysEnabled: s.half_days_enabled as boolean,
    halfDayRule: (s.half_day_rule_description ?? "before_all") as HalfDayRule,
    evesAreFullDaysOff: (s.eves_are_full_days_off ?? false) as boolean,
  }
}

const LOAD_ERROR = "Kunde inte hämta uppgifterna. Försök igen."

export async function fetchYearDataAction(year: number, view: View = "accrual"): Promise<YearData | { error: string }> {
  const { data: session } = await auth.getSession()
  if (!session?.user) return { error: "Ej inloggad" }

  const y = parseYear(year)
  if (!y.ok) return { error: y.error }
  const v = parseOneOf(view, VIEWS, "Vyn")
  if (!v.ok) return { error: v.error }

  try {
    const settings = await loadSettings(session.user.id)
    if (!settings) return { error: "Inga inställningar hittades" }
    const { poolRows, ...data } = await loadYearData(session.user.id, settings, y.value, v.value, todayStockholm())
    void poolRows // settings-only payload, not part of the action result
    return data
  } catch (e) {
    console.error("fetchYearDataAction failed", e)
    return { error: LOAD_ERROR }
  }
}

/** Remaining days for one window, used when only the view (calendar/accrual) changes. */
export async function fetchBalanceAction(
  year: number,
  view: View,
): Promise<(PoolBalance & { balanceWindow: AccrualWindow }) | { error: string }> {
  const { data: session } = await auth.getSession()
  if (!session?.user) return { error: "Ej inloggad" }

  const y = parseYear(year)
  if (!y.ok) return { error: y.error }
  const v = parseOneOf(view, VIEWS, "Vyn")
  if (!v.ok) return { error: v.error }

  try {
    const settings = await loadSettings(session.user.id)
    if (!settings) return { error: "Inga inställningar hittades" }
    const today = todayStockholm()
    const balanceWindow = balanceWindowFor(v.value, y.value, settings.accrualMonth, settings.accrualDay, today)
    return { ...(await fetchPoolBalance(session.user.id, balanceWindow, today)), balanceWindow }
  } catch (e) {
    console.error("fetchBalanceAction failed", e)
    return { error: LOAD_ERROR }
  }
}
