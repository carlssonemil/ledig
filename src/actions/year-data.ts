"use server"

import { getUser } from "@/lib/auth/session"
import { reportServerError } from "@/lib/monitoring/server"
import { parseYear } from "@/lib/validation"
import { readSettings } from "@/lib/vacation-state"
import { loadYearData, query, type YearData } from "@/lib/year-data-loader"

const LOAD_ERROR = "Kunde inte hämta uppgifterna. Försök igen."

export async function fetchYearDataAction(year: number): Promise<YearData | { error: string }> {
  const user = await getUser()
  if (!user) return { error: "Du är utloggad. Logga in igen." }

  const y = parseYear(year)
  if (!y.ok) return { error: y.error }

  try {
    const settings = await readSettings(query, user.id)
    if (!settings) return { error: LOAD_ERROR }
    return await loadYearData(user.id, settings, y.value)
  } catch (e) {
    reportServerError("fetchYearDataAction", e)
    return { error: LOAD_ERROR }
  }
}
