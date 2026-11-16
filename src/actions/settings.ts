"use server"

import { auth } from "@/lib/auth/server"
import { withTransaction } from "@/lib/db-tx"
import { redirect } from "next/navigation"
import { todayStockholm } from "@/lib/stockholm"
import {
  parseBatch,
  parseDayCount,
  parseLabel,
  parseOptionalDate,
  parseSettingsFields,
  parseUuid,
  type ParsedBatch,
} from "@/lib/validation"
import { blockedPoolsMessage, type BlockedPool } from "@/lib/blocked-pools"

export type { BlockedPool }

export interface PoolEntry {
  id: string
  poolType: "stored" | "extra"
  label: string | null
  dayCount: number
  accrualDate: string // YYYY-MM-DD
  expiryDate: string | null // YYYY-MM-DD
}

export interface NewExtraBatch {
  label: string
  dayCount: number
  expiryDate: string | null
}

export interface PoolUpdate {
  id: string
  dayCount: number
  label: string | null
  expiryDate: string | null
}

export interface SaveSettingsPayload {
  annualDays: number
  accrualDay: number
  accrualMonth: number
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: "before_all" | "before_select" | "manual"
  evesAreFullDaysOff: boolean
  poolsToDelete: string[]
  newExtraBatches: NewExtraBatch[]
  poolUpdates: PoolUpdate[]
}

/** `error?: never` on success lets callers keep writing `if (result.error)`. */
export type SaveSettingsResult =
  | { ok: true; error?: never; blockedPools?: never }
  | { error: string; blockedPools?: BlockedPool[] }

const GENERIC_ERROR = "Något gick fel när inställningarna skulle sparas. Försök igen."
const POOL_NAMES = { stored: "Sparade dagar", extra: "Extra dagar" } as const

type PoolUpdateParsed = { id: string; dayCount: number; label: string | null; expiryDate: string | null }

export async function saveSettingsAction(payload: SaveSettingsPayload): Promise<SaveSettingsResult> {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")
  const userId = session.user.id

  // ── Validation ───────────────────────────────────────────────────────────
  if (!payload || typeof payload !== "object") return { error: "Ogiltiga inställningar." }
  const fields = parseSettingsFields(payload)
  if (!fields.ok) return { error: fields.error }

  if (!Array.isArray(payload.poolsToDelete) || !Array.isArray(payload.poolUpdates) || !Array.isArray(payload.newExtraBatches)) {
    return { error: "Ogiltiga inställningar." }
  }
  const poolsToDelete: string[] = []
  for (const id of payload.poolsToDelete) {
    const r = parseUuid(id, "Poolen")
    if (!r.ok) return { error: r.error }
    poolsToDelete.push(r.value)
  }
  const updates: PoolUpdateParsed[] = []
  for (const u of payload.poolUpdates) {
    const id = parseUuid(u?.id, "Poolen")
    if (!id.ok) return { error: id.error }
    const dayCount = parseDayCount(u.dayCount, 0, 1000, "Antal dagar")
    if (!dayCount.ok) return { error: dayCount.error }
    const label = parseLabel(u.label)
    if (!label.ok) return { error: label.error }
    const expiryDate = parseOptionalDate(u.expiryDate, "Utgångsdatumet")
    if (!expiryDate.ok) return { error: expiryDate.error }
    updates.push({ id: id.value, dayCount: dayCount.value, label: label.value, expiryDate: expiryDate.value })
  }
  const newBatches: ParsedBatch[] = []
  for (const b of payload.newExtraBatches) {
    const r = parseBatch({ label: b?.label, count: b?.dayCount, expiryDate: b?.expiryDate }, "extra")
    if (!r.ok) return { error: r.error }
    newBatches.push(r.value)
  }

  const f = fields.value
  const today = todayStockholm()

  try {
    return await withTransaction(async (tx): Promise<SaveSettingsResult> => {
      const [locked] = await tx.query(`SELECT id FROM user_settings WHERE user_id = $1 FOR UPDATE`, [userId])
      if (!locked) return { error: "Inställningar hittades inte." }

      const pools = await tx.query(
        `SELECT p.id::text AS id, p.pool_type, p.label,
                COALESCE((SELECT SUM(CASE WHEN pd.is_half_day THEN 0.5 ELSE 1.0 END)::float
                          FROM planned_days pd WHERE pd.pool_id = p.id), 0) AS used,
                COALESCE((SELECT array_agg(pd.date::text ORDER BY pd.date)
                          FROM planned_days pd WHERE pd.pool_id = p.id), '{}') AS dates
         FROM vacation_day_pools p
         WHERE p.user_id = $1 AND p.pool_type IN ('stored', 'extra')`,
        [userId],
      )
      const byId = new Map(pools.map((p) => [p.id as string, p]))
      const nameOf = (p: Record<string, unknown>) =>
        ((p.label as string | null) || POOL_NAMES[p.pool_type as "stored" | "extra"])

      // Deleting a pool that still has planned days is blocked; nothing is saved.
      const blocked: BlockedPool[] = []
      for (const id of poolsToDelete) {
        const p = byId.get(id)
        const dates = (p?.dates as string[] | undefined) ?? []
        if (p && dates.length > 0) blocked.push({ poolId: id, label: nameOf(p), dates })
      }
      if (blocked.length > 0) return { error: blockedPoolsMessage(blocked), blockedPools: blocked }

      const deleted = new Set(poolsToDelete)
      for (const u of updates) {
        const p = byId.get(u.id)
        if (!p || deleted.has(u.id)) continue
        const used = Number(p.used)
        if (u.dayCount < used) {
          return {
            error: `"${nameOf(p)}" har ${used} planerade dagar och kan inte minskas till ${u.dayCount}. Ta bort planerade dagar först.`,
          }
        }
        if (p.pool_type === "extra" && !u.label) return { error: "Extra dagar behöver en etikett." }
      }

      await tx.query(
        `UPDATE user_settings SET
           annual_days = $2, accrual_day = $3, accrual_month = $4, working_days = $5,
           half_days_enabled = $6, half_day_rule_description = $7, eves_are_full_days_off = $8, updated_at = now()
         WHERE user_id = $1`,
        [userId, f.annualDays, f.accrualDay, f.accrualMonth, f.workingDays, f.halfDaysEnabled, f.halfDayRule, f.evesAreFullDaysOff],
      )
      // Changing annual_days rewrites the normal pool's day count.
      await tx.query(`UPDATE vacation_day_pools SET day_count = $2 WHERE user_id = $1 AND pool_type = 'normal'`, [userId, f.annualDays])

      if (poolsToDelete.length > 0) {
        await tx.query(
          `DELETE FROM vacation_day_pools WHERE user_id = $1 AND pool_type IN ('stored', 'extra') AND id = ANY($2::uuid[])`,
          [userId, poolsToDelete],
        )
      }
      for (const u of updates) {
        if (deleted.has(u.id)) continue
        await tx.query(
          `UPDATE vacation_day_pools SET day_count = $3, label = $4, expiry_date = $5::date
           WHERE id = $1::uuid AND user_id = $2 AND pool_type IN ('stored', 'extra')`,
          [u.id, userId, u.dayCount, u.label, u.expiryDate],
        )
      }
      for (const b of newBatches) {
        await tx.query(
          `INSERT INTO vacation_day_pools (user_id, pool_type, label, day_count, accrual_date, expiry_date)
           VALUES ($1, 'extra', $2, $3, $4::date, $5::date)`,
          [userId, b.label, b.count, today, b.expiryDate],
        )
      }
      return { ok: true }
    })
  } catch (e) {
    console.error("saveSettingsAction failed", e)
    return { error: GENERIC_ERROR }
  }
}
