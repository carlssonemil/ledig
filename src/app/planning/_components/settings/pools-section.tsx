"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import type { PoolEntry } from "@/actions/settings"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Stepper } from "@/components/ui/stepper"
import { NewBatchRow, PoolEditRow } from "./pool-edit-row"
import { validatePoolFields, type PoolsDraft } from "./pool-draft"

interface PoolsSectionProps {
  original: PoolEntry[]
  draft: PoolsDraft
  onDraftChange: (next: PoolsDraft) => void
}

export function PoolsSection({ original, draft, onDraftChange }: PoolsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState("")
  const [days, setDays] = useState(1)
  const [expiry, setExpiry] = useState<string | null>(null)

  const stored = draft.pools.filter((p) => p.poolType === "stored")
  const extra = draft.pools.filter((p) => p.poolType === "extra")
  const addProblem = validatePoolFields("extra", { label, dayCount: days })

  function updatePool(id: string, changes: Partial<Pick<PoolEntry, "dayCount" | "label" | "expiryDate">>) {
    onDraftChange({ ...draft, pools: draft.pools.map((p) => (p.id === id ? { ...p, ...changes } : p)) })
  }
  function deletePool(id: string) {
    if (editingId === id) setEditingId(null)
    onDraftChange({ ...draft, pools: draft.pools.filter((p) => p.id !== id), deletedIds: [...draft.deletedIds, id] })
  }
  function cancelEdit(id: string) {
    const prev = original.find((p) => p.id === id)
    if (prev) onDraftChange({ ...draft, pools: draft.pools.map((p) => (p.id === id ? { ...prev } : p)) })
    setEditingId(null)
  }
  function resetAdd() {
    setAdding(false)
    setLabel("")
    setDays(1)
    setExpiry(null)
  }
  function addBatch() {
    if (addProblem) return
    onDraftChange({ ...draft, newBatches: [...draft.newBatches, { label: label.trim(), dayCount: days, expiryDate: expiry }] })
    resetAdd()
  }

  const rowProps = (pool: PoolEntry) => ({
    pool,
    editing: editingId === pool.id,
    onEdit: () => setEditingId(pool.id),
    onDone: () => setEditingId(null),
    onCancel: () => cancelEdit(pool.id),
    onChange: (c: Partial<Pick<PoolEntry, "dayCount" | "label" | "expiryDate">>) => updatePool(pool.id, c),
    onDelete: () => deletePool(pool.id),
  })

  return (
    <section aria-labelledby="settings-pools">
      <h2 id="settings-pools" className="font-semibold text-ink">Sparade och extra dagar</h2>
      <p className="mt-0.5 text-sm text-ink-mute">Dagar från tidigare år och extra dagar från din arbetsgivare</p>

      <div className="mt-4">
        <h3 className="mb-2 text-sm tracking-wide text-ink-mute">Sparade dagar</h3>
        <div className="space-y-2">
          {stored.map((pool) => (
            <div key={pool.id} className="overflow-hidden rounded-lg border border-hairline">
              <PoolEditRow {...rowProps(pool)} />
            </div>
          ))}
          {stored.length === 0 && <p className="py-1 text-xs text-ink-mute/60">Inga sparade dagar</p>}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="mb-2 text-sm tracking-wide text-ink-mute">Extra dagar</h3>
        <div className="divide-y divide-hairline overflow-hidden rounded-lg border border-hairline">
          {extra.map((pool) => (
            <PoolEditRow key={pool.id} {...rowProps(pool)} />
          ))}
          {draft.newBatches.map((b, idx) => (
            <NewBatchRow
              key={`new-${idx}`}
              {...b}
              onDelete={() => onDraftChange({ ...draft, newBatches: draft.newBatches.filter((_, i) => i !== idx) })}
            />
          ))}

          {adding ? (
            <div className="space-y-2.5 bg-bg p-3">
              <div className="grid grid-cols-2 gap-2">
                <Field>
                  <FieldLabel>Etikett</FieldLabel>
                  <Input
                    type="text"
                    placeholder="t.ex. Övertidskomp"
                    value={label}
                    maxLength={60}
                    aria-label="Etikett för nya extra dagar"
                    onChange={(e) => setLabel(e.target.value)}
                    className="h-8 text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>Dagar</FieldLabel>
                  <Stepper value={days} min={0.5} step={0.5} max={365} label="Antal nya extra dagar" onChange={setDays} />
                </Field>
              </div>
              <Field>
                <FieldLabel className="text-xs">
                  Utgår <span className="text-ink-mute/60">(valfritt)</span>
                </FieldLabel>
                <DatePicker value={expiry} label="Utgångsdatum för nya extra dagar" onChange={setExpiry} />
              </Field>
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="xs" onClick={resetAdd}>
                  Avbryt
                </Button>
                <Button size="xs" rounded="pill" onClick={addBatch} disabled={!!addProblem}>
                  Lägg till
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 bg-bg-sunk py-2.5 text-xs font-medium text-accent outline-none transition-colors hover:text-accent/80 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
              <Plus aria-hidden className="size-3.5" />
              Lägg till extra dagar
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
