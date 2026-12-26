"use server"

import { auth } from "@/lib/auth/server"
import { reportServerError } from "@/lib/monitoring/server"
import { parseYear } from "@/lib/validation"
import { readSettings } from "@/lib/vacation-state"
import { loadYearData, query, type YearData } from "@/lib/year-data-loader"

const LOAD_ERROR = "Kunde inte hämta uppgifterna. Försök igen."

export async function fetchYearDataAction(year: number): Promise<YearData | { error: string }> {
  const { data: session } = await auth.getSession()
  if (!session?.user) return { error: "Du är utloggad. Logga in igen." }

  const y = parseYear(year)
  if (!y.ok) return { error: y.error }

  try {
    const settings = await readSettings(query, session.user.id)
    if (!settings) return { error: LOAD_ERROR }
    return await loadYearData(session.user.id, settings, y.value)
  } catch (e) {
    reportServerError("fetchYearDataAction", e)
    return { error: LOAD_ERROR }
  }
}
