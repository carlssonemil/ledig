import type { PoolEntry, NewExtraBatch, PoolUpdate } from "@/actions/settings"
import type { BlockedPool } from "@/lib/blocked-pools"
import { addDays } from "@/lib/date-key"
import { MAX_LABEL_LENGTH } from "@/lib/validation"

/** Local, unsaved edits to the stored/extra pools. */
export type PoolsDraft = {
  pools: PoolEntry[]
  deletedIds: string[]
  newBatches: NewExtraBatch[]
}

export function initialPoolsDraft(pools: PoolEntry[]): PoolsDraft {
  return { pools: pools.map((p) => ({ ...p })), deletedIds: [], newBatches: [] }
}

/** Human name of a pool: its label, or "Sparade dagar 2025" for an unlabelled stored pool. */
export function poolDisplayName(pool: Pick<PoolEntry, "poolType" | "label" | "accrualDate">): string {
  const label = pool.label?.trim()
  if (label) return label
  return pool.poolType === "stored" ? `Sparade dagar ${pool.accrualDate.slice(0, 4)}` : "Extra dagar"
}

/** True when `expiryDate` is today or within `days` days after it. */
export function expiresSoon(expiryDate: string, todayKey: string, days = 30): boolean {
  return expiryDate >= todayKey && expiryDate <= addDays(todayKey, days)
}

/**
 * Validates a label/day count the way the server does: extra pools (and new batches) need a label,
 * labels are at most 60 characters, and at least half a day is required.
 */
export function validatePoolFields(
  kind: "stored" | "extra",
  fields: { label: string | null; dayCount: number },
): string | null {
  const label = fields.label?.trim() ?? ""
  if (kind === "extra" && !label) return "Extra dagar behöver en etikett."
  if (label.length > MAX_LABEL_LENGTH) return `Etiketten får vara högst ${MAX_LABEL_LENGTH} tecken.`
  if (!(fields.dayCount >= 0.5)) return "Ange minst en halv dag."
  return null
}

/** First validation error among all pools that will be saved, or null. */
export function validatePoolsDraft(draft: PoolsDraft): string | null {
  for (const p of draft.pools) {
    if (draft.deletedIds.includes(p.id)) continue
    const err = validatePoolFields(p.poolType, p)
    if (err) return `${poolDisplayName(p)}: ${err}`
  }
  return null
}

/** Payload rows for the pools that are kept; labels are trimmed (blank becomes null). */
export function buildPoolUpdates(draft: PoolsDraft): PoolUpdate[] {
  return draft.pools
    .filter((p) => !draft.deletedIds.includes(p.id))
    .map((p) => ({
      id: p.id,
      dayCount: p.dayCount,
      label: p.label?.trim() || null,
      expiryDate: p.expiryDate,
    }))
}

/** Puts pools the server refused to delete back into the draft so a retry does not loop. */
export function restoreBlockedPools(draft: PoolsDraft, original: PoolEntry[], blocked: BlockedPool[]): PoolsDraft {
  const ids = new Set(blocked.map((b) => b.poolId))
  const restored = original.filter((p) => ids.has(p.id) && !draft.pools.some((d) => d.id === p.id)).map((p) => ({ ...p }))
  return {
    ...draft,
    pools: [...draft.pools, ...restored].sort(
      (a, b) => a.poolType.localeCompare(b.poolType) || a.accrualDate.localeCompare(b.accrualDate),
    ),
    deletedIds: draft.deletedIds.filter((id) => !ids.has(id)),
  }
}
