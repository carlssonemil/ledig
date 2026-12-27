"use server"

import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import type { DayMark } from "@/lib/day-map"
import { parseDate, parseOneOf } from "@/lib/validation"
import { readMarks, readSettings } from "@/lib/vacation-state"

/** Marks one day as a half-day or a workday, or removes the mark (null). Returns the mark it had, for undo. */
export async function setDayMarkAction(input: {
  date: string
  kind: DayMark | null
}): Promise<{ ok: true; previous: DayMark | null } | { error: string }> {
  const { id: userId } = await requireUser()

  const copy = await getCopy()

  const date = parseDate(input?.date, "day")
  if (!date.ok) return { error: date.error(copy) }
  const kind = input.kind === null ? null : parseOneOf(input.kind, ["half", "work"] as const, "choice")
  if (kind && !kind.ok) return { error: kind.error(copy) }

  try {
    return await withTransaction(async ({ query }) => {
      if (!(await readSettings(query, userId, true))) return { error: copy.errors.notSetUp }
      const planned = await query(`SELECT 1 FROM planned_days WHERE user_id = $1 AND date = $2::date`, [userId, date.value])
      if (planned.length > 0) return { error: copy.errors.hasVacation }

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
    return { error: copy.errors.later }
  }
}
