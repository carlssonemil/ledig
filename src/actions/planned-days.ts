"use server"

import { auth } from "@/lib/auth/server"
import { sql } from "@/lib/db"
import { withTransaction } from "@/lib/db-tx"
import { redirect } from "next/navigation"
import {
  allocateDays,
  canBeHalfDay,
  inclusiveDayCount,
  MAX_RANGE_DAYS,
  rangePlanDays,
  type PlanDay,
  type PoolInfo,
  type UsageEntry,
} from "@/lib/allocation"
import { createDayClassifier } from "@/lib/day-calendar"
import type { PoolType } from "@/lib/day-map"
import { getHolidaysForRange, type HalfDayRule } from "@/lib/holidays"
import { parseDate, parseLabel, POOL_TYPES } from "@/lib/validation"

export type PlannedEntryResult = {
  id: string
  date: string
  poolId: string
  poolType: PoolType
  isHalfDay: boolean
}

export type PlanResult =
  | { ok: true; planned: PlannedEntryResult[]; skipped: number }
  | { error: string }
export type RemoveDayResult = { ok: true; removed: boolean } | { error: string }

export interface PlanDayInput {
  date: string
  poolType: PoolType
  label: string | null
  /** Only honoured on half-day eves (or with the manual half-day rule); false charges a full day. */
  isHalfDay: boolean
}

export interface PlanRangeInput {
  from: string
  to: string
  /** Allowed pool types in order of preference; the server picks the concrete pool per day. */
  poolTypes: PoolType[]
  label: string | null
}

const GENERIC_ERROR = "Något gick fel. Försök igen om en stund."

async function requireUserId(): Promise<string> {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")
  return session.user.id
}

type Request = {
  from: string
  to: string
  poolTypes: PoolType[]
  label: string | null
  /** Set for single-day planning: the requested half-day flag. */
  single?: { isHalfDay: boolean }
}

async function plan(userId: string, req: Request): Promise<PlanResult> {
  // Holidays decide what a day costs. Fetched before the transaction (network) and never guessed.
  const { holidays, failedYears } = await getHolidaysForRange(req.from, req.to)
  if (failedYears.length > 0) {
    return { error: "Kunde inte hämta röda dagar just nu, så vi kan inte räkna ut kostnaden. Försök igen om en stund." }
  }

  return withTransaction(async (tx): Promise<PlanResult> => {
    // Serialises concurrent planning/settings calls per user.
    const [s] = await tx.query(
      `SELECT working_days, accrual_month, accrual_day, half_days_enabled, half_day_rule_description,
              eves_are_full_days_off, onboarding_complete
       FROM user_settings WHERE user_id = $1 FOR UPDATE`,
      [userId],
    )
    if (!s || !s.onboarding_complete) return { error: "Slutför uppsättningen av din semesterprofil först." }

    const halfDaysEnabled = s.half_days_enabled as boolean
    const rule = (s.half_day_rule_description as HalfDayRule | null) ?? null
    const classify = createDayClassifier(
      {
        workingDays: s.working_days as number[],
        halfDaysEnabled,
        halfDayRule: rule ?? "before_all",
        evesAreFullDaysOff: s.eves_are_full_days_off as boolean,
      },
      holidays,
    )

    const poolRows = await tx.query(
      `SELECT id::text AS id, pool_type, day_count::float AS total, accrual_date::text AS accrual_date,
              expiry_date::text AS expiry_date
       FROM vacation_day_pools WHERE user_id = $1`,
      [userId],
    )
    const pools: PoolInfo[] = poolRows.map((r) => ({
      id: r.id as string,
      poolType: r.pool_type as PoolType,
      total: Number(r.total),
      accrualDate: r.accrual_date as string,
      expiryDate: (r.expiry_date as string | null) ?? null,
    }))
    const poolTypeById = new Map(pools.map((p) => [p.id, p.poolType]))

    const plannedRows = await tx.query(
      `SELECT pool_id::text AS pool_id, date::text AS date, is_half_day, label FROM planned_days WHERE user_id = $1`,
      [userId],
    )
    const existing = new Map<string, { isHalfDay: boolean; label: string | null }>()
    const usage: UsageEntry[] = []
    for (const r of plannedRows) {
      const date = r.date as string
      if (date >= req.from && date <= req.to) {
        existing.set(date, { isHalfDay: r.is_half_day as boolean, label: (r.label as string | null) ?? null })
      } else {
        usage.push({ poolId: r.pool_id as string, date, cost: r.is_half_day ? 0.5 : 1 })
      }
    }

    let days: PlanDay[]
    let skipped = 0
    if (req.single) {
      const base = classify(req.from)
      if (base.cost === 0 && !existing.has(req.from)) {
        return { error: "Det går inte att planera semester på en ledig dag." }
      }
      if (req.single.isHalfDay && !canBeHalfDay(base, halfDaysEnabled, rule)) {
        return { error: "Halvdag kan bara väljas på dagar före röda dagar." }
      }
      days = [{ date: req.from, cost: req.single.isHalfDay ? 0.5 : 1 }]
    } else {
      const half = new Map([...existing].map(([d, e]) => [d, e.isHalfDay]))
      ;({ days, skipped } = rangePlanDays(req.from, req.to, classify, half))
      if (days.length === 0) return { error: "Inga arbetsdagar i det här intervallet." }
    }

    const result = allocateDays({
      days,
      poolTypes: req.poolTypes,
      pools,
      usage,
      accrualMonth: s.accrual_month as number,
      accrualDay: s.accrual_day as number,
    })
    if (!result.ok) return { error: result.error }
    const { assignments } = result

    const saved = await tx.query(
      `INSERT INTO planned_days (user_id, pool_id, date, is_half_day, label)
       SELECT $1, t.pool_id, t.date, t.is_half_day, t.label
       FROM unnest($2::uuid[], $3::date[], $4::bool[], $5::text[]) AS t(pool_id, date, is_half_day, label)
       ON CONFLICT (user_id, date) DO UPDATE SET
         pool_id     = EXCLUDED.pool_id,
         is_half_day = EXCLUDED.is_half_day,
         label       = EXCLUDED.label
       RETURNING id::text AS id, date::text AS date, pool_id::text AS pool_id, is_half_day`,
      [
        userId,
        assignments.map((a) => a.poolId),
        assignments.map((a) => a.date),
        assignments.map((a) => a.cost === 0.5),
        // A range keeps an existing label unless a new one is given; a single day sets it exactly.
        assignments.map((a) => (req.single ? req.label : (req.label ?? existing.get(a.date)?.label ?? null))),
      ],
    )

    const planned = saved
      .map((r) => ({
        id: r.id as string,
        date: r.date as string,
        poolId: r.pool_id as string,
        poolType: poolTypeById.get(r.pool_id as string) as PoolType,
        isHalfDay: r.is_half_day as boolean,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
    return { ok: true, planned, skipped }
  })
}

export async function planDayAction(input: PlanDayInput): Promise<PlanResult> {
  const userId = await requireUserId()

  const date = parseDate(input?.date)
  if (!date.ok) return { error: date.error }
  const label = parseLabel(input.label)
  if (!label.ok) return { error: label.error }
  if (!POOL_TYPES.includes(input.poolType)) return { error: "Ogiltig pool." }
  if (typeof input.isHalfDay !== "boolean") return { error: "Ogiltigt val av halvdag." }

  try {
    return await plan(userId, {
      from: date.value,
      to: date.value,
      poolTypes: [input.poolType],
      label: label.value,
      single: { isHalfDay: input.isHalfDay },
    })
  } catch (e) {
    console.error("planDayAction failed", e)
    return { error: GENERIC_ERROR }
  }
}

export async function planRangeAction(input: PlanRangeInput): Promise<PlanResult> {
  const userId = await requireUserId()

  const from = parseDate(input?.from, "Från-datumet")
  if (!from.ok) return { error: from.error }
  const to = parseDate(input.to, "Till-datumet")
  if (!to.ok) return { error: to.error }
  if (to.value < from.value) return { error: "Från-datum måste vara före till-datum." }
  if (inclusiveDayCount(from.value, to.value) > MAX_RANGE_DAYS) {
    return { error: `Intervallet får vara högst ${MAX_RANGE_DAYS} dagar.` }
  }
  const label = parseLabel(input.label)
  if (!label.ok) return { error: label.error }
  if (!Array.isArray(input.poolTypes) || input.poolTypes.length === 0) return { error: "Ingen pool vald." }
  if (!input.poolTypes.every((t) => POOL_TYPES.includes(t))) return { error: "Ogiltig pool." }
  const poolTypes = [...new Set(input.poolTypes)]

  try {
    return await plan(userId, { from: from.value, to: to.value, poolTypes, label: label.value })
  } catch (e) {
    console.error("planRangeAction failed", e)
    return { error: GENERIC_ERROR }
  }
}

export async function removePlannedDayAction(date: string): Promise<RemoveDayResult> {
  const userId = await requireUserId()

  const parsed = parseDate(date)
  if (!parsed.ok) return { error: parsed.error }

  try {
    const rows = await sql`
      DELETE FROM planned_days
      WHERE user_id = ${userId} AND date = ${parsed.value}::date
      RETURNING id
    `
    return { ok: true, removed: rows.length > 0 }
  } catch (e) {
    console.error("removePlannedDayAction failed", e)
    return { error: GENERIC_ERROR }
  }
}
