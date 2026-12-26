"use server"

import { auth } from "@/lib/auth/server"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import type { DayMark } from "@/lib/day-map"
import { parseDate, parseOneOf } from "@/lib/validation"
import { readMarks, readSettings } from "@/lib/vacation-state"
import { redirect } from "next/navigation"

/** Marks one day as a half-day or a workday, or removes the mark (null). Returns the mark it had, for undo. */
export async function setDayMarkAction(input: {
  date: string
  kind: DayMark | null
}): Promise<{ ok: true; previous: DayMark | null } | { error: string }> {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")
  const userId = session.user.id

  const date = parseDate(input?.date, "Dagen")
  if (!date.ok) return { error: date.error }
  const kind = input.kind === null ? null : parseOneOf(input.kind, ["half", "work"] as const, "Valet")
  if (kind && !kind.ok) return { error: kind.error }

  try {
    return await withTransaction(async ({ query }) => {
      if (!(await readSettings(query, userId, true))) return { error: "Slutför uppsättningen av din semester först." }
      const planned = await query(`SELECT 1 FROM planned_days WHERE user_id = $1 AND date = $2::date`, [userId, date.value])
      if (planned.length > 0) return { error: "Du har semester den dagen. Ändra semestern i stället." }

      const previous = (await readMarks(query, userId, date.value, date.value)).get(date.value) ?? null
      if (kind) {
        await query(
          `INSERT INTO day_marks (user_id, date, kind) VALUES ($1, $2::date, $3)
           ON CONFLICT (user_id, date) DO UPDATE SET kind = EXCLUDED.kind`,
          [userId, date.value, kind.value],
        )
      } else {
        await query(`DELETE FROM day_marks WHERE user_id = $1 AND date = $2::date`, [userId, date.value])
      }
      return { ok: true as const, previous }
    })
  } catch (e) {
    reportServerError("setDayMarkAction", e)
    return { error: "Något gick fel. Försök igen om en stund." }
  }
}
