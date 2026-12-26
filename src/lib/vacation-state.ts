import type { AnnualDays } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import type { DayMark, PoolType } from "@/lib/day-map"
import type { PoolInfo } from "@/lib/pool-rules"
import { SETTINGS_COLUMNS, settingsFromRow, type Settings } from "@/lib/settings-row"

/** Runs a parameterised query. Both the plain client and a transaction fit. */
export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>

export type VacationState = { settings: Settings; pools: PoolInfo[]; planned: PlannedEntry[] }

/** Settings of a user who has finished setup, else null. `lock` makes concurrent changes by the same user wait. */
export async function readSettings(query: Query, userId: string, lock = false): Promise<Settings | null> {
  const [row] = await query(
    `SELECT ${SETTINGS_COLUMNS}, onboarding_complete FROM user_settings WHERE user_id = $1${lock ? " FOR UPDATE" : ""}`,
    [userId],
  )
  return row?.onboarding_complete ? settingsFromRow(row) : null
}

export async function readPools(query: Query, userId: string): Promise<PoolInfo[]> {
  const rows = await query(
    `SELECT id::text AS id, pool_type, label, day_count::float AS total, accrual_date::text AS accrual_date,
            expiry_date::text AS expiry_date,
            CASE WHEN pool_type = 'normal' THEN
              (SELECT json_agg(json_build_object('fromYear', a.from_year, 'days', a.days::float) ORDER BY a.from_year)
               FROM annual_days a WHERE a.user_id = vacation_day_pools.user_id)
            END AS annual
     FROM vacation_day_pools WHERE user_id = $1 ORDER BY pool_type, accrual_date, created_at`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id as string,
    poolType: r.pool_type as PoolType,
    label: (r.label as string | null) ?? null,
    total: Number(r.total),
    ...(r.pool_type === "normal" && { annual: (r.annual as AnnualDays[] | null) ?? [] }),
    accrualDate: r.accrual_date as string,
    expiryDate: (r.expiry_date as string | null) ?? null,
  }))
}

/** Replaces the user's rows. For transactions. */
export async function writeAnnualDays(query: Query, userId: string, rows: readonly AnnualDays[]): Promise<void> {
  await query(`DELETE FROM annual_days WHERE user_id = $1`, [userId])
  if (rows.length === 0) return
  await query(
    `INSERT INTO annual_days (user_id, from_year, days) SELECT $1, t.from_year, t.days FROM unnest($2::int[], $3::numeric[]) AS t(from_year, days)`,
    [userId, rows.map((r) => r.fromYear), rows.map((r) => r.days)],
  )
}

/** Every planned day of the user, of all years: days left and limits are counted from the whole list. */
export async function readPlanned(query: Query, userId: string): Promise<PlannedEntry[]> {
  const rows = await query(
    `SELECT pd.id::text AS id, pd.date::text AS date, pd.label, pd.pool_id::text AS pool_id, p.pool_type
     FROM planned_days pd JOIN vacation_day_pools p ON p.id = pd.pool_id
     WHERE pd.user_id = $1 ORDER BY pd.date`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id as string,
    date: r.date as string,
    label: (r.label as string | null) ?? null,
    poolId: r.pool_id as string,
    poolType: r.pool_type as PoolType,
  }))
}

export async function readMarks(query: Query, userId: string, from: string, to: string): Promise<Map<string, DayMark>> {
  const rows = await query(
    `SELECT date::text AS date, kind FROM day_marks WHERE user_id = $1 AND date BETWEEN $2::date AND $3::date`,
    [userId, from, to],
  )
  return new Map(rows.map((r) => [r.date as string, r.kind as DayMark]))
}

/** Locks the user's settings row, then reads what planning needs. Null before setup is finished. For transactions. */
export async function lockVacationState(query: Query, userId: string): Promise<VacationState | null> {
  const settings = await readSettings(query, userId, true)
  if (!settings) return null
  // One after the other: a transaction has a single connection.
  const pools = await readPools(query, userId)
  return { settings, pools, planned: await readPlanned(query, userId) }
}
