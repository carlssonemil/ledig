import type { Copy } from "@/lib/copy/sv"
import type { PlannedEntry } from "@/lib/day-calendar"
import type { DayMark, PoolType } from "@/lib/day-map"
import type { PoolInfo } from "@/lib/pool-rules"
import { shownLabel } from "@/lib/saved-days"
import type { Settings } from "@/lib/settings-row"
import { capitalize } from "@/lib/utils"

/** Everything a user has put into Ledig. Add new user data here. */
export type ExportedData = {
  account: { name: string; email: string }
  settings: Settings | null
  pools: PoolInfo[]
  planned: PlannedEntry[]
  marks: Map<string, DayMark>
}

/** Everything, for moving it to another service. */
export function toJson({ marks, ...data }: ExportedData, exportedAt: string): string {
  return JSON.stringify({ exportedAt, ...data, marks: [...marks].map(([date, kind]) => ({ date, kind })) }, null, 2)
}

const cell = (value: string | null) => {
  const text = value ?? ""
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** One row for each vacation day. Swedish Excel wants semicolons, and the mark at the start to get "å" right. */
export function toCsv(copy: Copy, { planned, pools }: Pick<ExportedData, "planned" | "pools">): string {
  const batch = new Map(pools.map((p) => [p.id, shownLabel(copy, p)]))
  const kind = (pool: PoolType) => capitalize(copy.kinds[pool].one)
  const rows = [copy.csv, ...planned.map((d) => [d.date, kind(d.poolType), d.label, batch.get(d.poolId) ?? null])]
  return `\ufeff${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`
}
