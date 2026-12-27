"use server"

import { getUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { reportServerError } from "@/lib/monitoring/server"
import { parseYear } from "@/lib/validation"
import { readSettings } from "@/lib/vacation-state"
import { loadYearData, query, type YearData } from "@/lib/year-data-loader"

export async function fetchYearDataAction(year: number): Promise<YearData | { error: string }> {
  const copy = await getCopy()
  const user = await getUser()
  if (!user) return { error: copy.errors.signedOut }

  const y = parseYear(year)
  if (!y.ok) return { error: y.error(copy) }

  try {
    const settings = await readSettings(query, user.id)
    if (!settings) return { error: copy.errors.load }
    return await loadYearData(user.id, settings, y.value)
  } catch (e) {
    reportServerError("fetchYearDataAction", e)
    return { error: copy.errors.load }
  }
}
