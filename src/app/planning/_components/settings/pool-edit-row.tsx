"use client"

import { Pencil, Trash2 } from "lucide-react"
import type { PoolEntry } from "@/actions/settings"
import { Button } from "@/components/ui/button"
import { FormCard } from "@/components/ui/form-card"
import { DatePicker } from "@/components/ui/date-picker"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Stepper } from "@/components/ui/stepper"
import { formatDateList } from "@/lib/blocked-pools"
import { formatDays } from "@/lib/planning-view"
import { todayStockholm } from "@/lib/stockholm"
import { cn } from "@/lib/utils"
import { expiresSoon, poolDisplayName, validatePoolFields } from "./pool-draft"

type Changes = Partial<Pick<PoolEntry, "dayCount" | "label" | "expiryDate">>

interface PoolEditRowProps {
  pool: PoolEntry
  editing: boolean
  onEdit: () => void
  onDone: () => void
  onCancel: () => void
  onChange: (changes: Changes) => void
  onDelete: () => void
}

const POOL_DOT = { stored: "bg-[var(--cell-stored)]", extra: "bg-[var(--cell-extra)]" } as const

/** One stored or extra pool: a bordered summary row with edit/delete, or the inline editor as a neutral form card. */
export function PoolEditRow({ pool, editing, onEdit, onDone, onCancel, onChange, onDelete }: PoolEditRowProps) {
  const name = poolDisplayName(pool)
  const isExtra = pool.poolType === "extra"
  const problem = editing ? validatePoolFields(pool.poolType, pool) : null

  if (editing) {
    return (
      <FormCard>
        <div className="grid grid-cols-2 gap-3">
          {isExtra && (
            <Field>
              <FieldLabel>Etikett</FieldLabel>
              <Input
                type="text"
                value={pool.label ?? ""}
                maxLength={60}
                aria-label={`Etikett för ${name}`}
                aria-invalid={problem ? true : undefined}
                onChange={(e) => onChange({ label: e.target.value })}
                className="h-9 text-sm"
              />
            </Field>
          )}
          <Field>
            <FieldLabel>Dagar</FieldLabel>
            <Stepper value={pool.dayCount} min={0.5} step={0.5} max={365} label={`Dagar i ${name}`} onChange={(v) => onChange({ dayCount: v })} />
          </Field>
          <Field className={isExtra ? "col-span-2" : undefined}>
            <FieldLabel>Utgår</FieldLabel>
            <DatePicker value={pool.expiryDate} label={`Utgångsdatum för ${name}`} onChange={(v) => onChange({ expiryDate: v })} />
          </Field>
        </div>
        {problem && (
          <p role="alert" className="mt-3 text-xs font-semibold text-warn">
            {problem}
          </p>
        )}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} aria-label={`Avbryt redigering av ${name}`}>
            Avbryt
          </Button>
          <Button size="sm" rounded="pill" onClick={onDone} disabled={!!problem} aria-label={`Klart med ${name}`}>
            Klart
          </Button>
        </div>
      </FormCard>
    )
  }

  return (
    <div className="flex items-center gap-3 rounded-md border border-hairline px-3 py-2.5">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", POOL_DOT[pool.poolType])} />
      <PoolSummary
        name={isExtra ? name : `${formatDays(pool.dayCount)} dagar`}
        dayCount={isExtra ? pool.dayCount : null}
        badge={isExtra ? null : `från ${pool.accrualDate.slice(0, 4)}`}
        expiryDate={pool.expiryDate}
      />
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Redigera ${name}`}>
          <Pencil className="size-4" />
        </Button>
        <DeleteButton name={name} onClick={onDelete} />
      </div>
    </div>
  )
}

/** A batch added in this session and not saved yet (read-only, can only be removed). */
export function NewBatchRow({ label, dayCount, expiryDate, onDelete }: { label: string; dayCount: number; expiryDate: string | null; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-hairline px-3 py-2.5">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", POOL_DOT.extra)} />
      <PoolSummary name={label} dayCount={dayCount} badge="ny" expiryDate={expiryDate} />
      <DeleteButton name={label} onClick={onDelete} />
    </div>
  )
}

function PoolSummary({ name, dayCount, badge, expiryDate }: { name: string; dayCount: number | null; badge: string | null; expiryDate: string | null }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-sm font-medium text-ink">
        {name}
        {dayCount !== null && ` • ${formatDays(dayCount)} dagar`}
        {badge && (
          <span className="ml-2 inline-flex items-center rounded-full bg-bg-sunk px-2 py-0.5 text-[length:var(--text-micro)] font-medium text-ink-mute">
            {badge}
          </span>
        )}
      </p>
      <ExpiryLine expiryDate={expiryDate} />
    </div>
  )
}

function DeleteButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon-sm" onClick={onClick} aria-label={`Ta bort ${name}`}>
      <Trash2 className="size-4" />
    </Button>
  )
}

function ExpiryLine({ expiryDate }: { expiryDate: string | null }) {
  if (!expiryDate) return <p className="text-xs text-ink-mute">utgår aldrig</p>
  const soon = expiresSoon(expiryDate, todayStockholm())
  return <p className={cn("text-xs", soon ? "text-warn" : "text-ink-mute")}>utgår {formatDateList([expiryDate])}</p>
}
