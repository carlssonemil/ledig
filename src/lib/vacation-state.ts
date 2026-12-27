import type { AnnualDays } from "@/lib/annual-days"
import type { PlannedEntry } from "@/lib/day-calendar"
import type { DayMark, PoolType } from "@/lib/day-map"
import type { PoolInfo } from "@/lib/pool-rules"
import { withYearBatches, yearBatchId } from "@/lib/saved-days"
import { SETTINGS_COLUMNS, settingsFromRow, type Settings } from "@/lib/settings-row"
import { todayStockholm } from "@/lib/stockholm"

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

/** The rows as they are. What planning works from also has the batches that follow a year: see `withYearBatches`. */
export async function readPools(query: Query, userId: string): Promise<PoolInfo[]> {
  const rows = await query(
    `SELECT id::text AS id, pool_type, label, day_count::float AS total, accrual_date::text AS accrual_date,
            expiry_date::text AS expiry_date, saved_from, follows_year,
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
    ...(r.saved_from !== null && { savedFrom: r.saved_from as number, followsYear: r.follows_year as boolean }),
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
  const planned = await readPlanned(query, userId)
  return { settings, planned, pools: withYearBatches(pools, { planned, settings, todayKey: todayStockholm() }) }
}

export type YearBatchRow = Pick<PoolInfo, "label" | "total" | "accrualDate" | "expiryDate"> & { savedFrom: number; followsYear: boolean }

/** Creates or changes the batch saved from a year, and returns its id. For transactions. */
export async function writeYearBatch(query: Query, userId: string, b: YearBatchRow): Promise<string> {
  const [row] = await query(
    `INSERT INTO vacation_day_pools (user_id, pool_type, label, day_count, accrual_date, expiry_date, saved_from, follows_year)
     VALUES ($1, 'stored', $2, $3, $4::date, $5::date, $6, $7)
     ON CONFLICT (user_id, saved_from) WHERE saved_from IS NOT NULL DO UPDATE SET
       label = EXCLUDED.label, day_count = EXCLUDED.day_count, accrual_date = EXCLUDED.accrual_date,
       expiry_date = EXCLUDED.expiry_date, follows_year = EXCLUDED.follows_year
     RETURNING id::text AS id`,
    [userId, b.label, b.total, b.accrualDate, b.expiryDate, b.savedFrom, b.followsYear],
  )
  return row.id as string
}

/** Gives the batches among `poolIds` that have no row yet one each. Returns their real ids. For transactions. */
export async function ensureYearBatches(query: Query, userId: string, pools: PoolInfo[], poolIds: readonly string[]): Promise<Map<string, string>> {
  const ids = new Map<string, string>()
  for (const p of pools) {
    if (!p.savedFrom || p.id !== yearBatchId(p.savedFrom) || !poolIds.includes(p.id)) continue
    ids.set(p.id, await writeYearBatch(query, userId, { ...p, savedFrom: p.savedFrom, followsYear: true }))
  }
  return ids
}
