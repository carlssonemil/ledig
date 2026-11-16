"use client"

import { useImperativeHandle, useState, type Ref } from "react"
import { Trash2 } from "lucide-react"
import { format, parseISO } from "date-fns"
import { sv } from "date-fns/locale"
import { StepShell } from "./step-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Stepper } from "@/components/ui/stepper"
import { DatePicker } from "@/components/ui/date-picker"
import type { StepProps, WizardBatch, WizardBatches } from "./wizard"

/** Lets the wizard collect an add-form the user filled in but never confirmed. */
export interface CarryoverHandle {
  /** Committed batches plus any valid, still-open form. */
  collect: () => WizardBatches
}

interface BatchForm {
  label: string
  count: number
  expiryDate: string
}

const emptyForm = (): BatchForm => ({ label: "", count: 1, expiryDate: "" })

/** State of one "add a batch" form; `commit` appends via `onAdd`, `pending` is the form as an item if it is valid. */
function useBatchForm(onAdd: (item: WizardBatch) => void) {
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState<BatchForm>(emptyForm)

  const toItem = (): WizardBatch | null =>
    form.label.trim() && form.count >= 1
      ? { id: crypto.randomUUID(), label: form.label.trim(), count: form.count, expiryDate: form.expiryDate }
      : null

  const cancel = () => {
    setAdding(false)
    setForm(emptyForm())
  }

  return {
    adding,
    form,
    setForm,
    start: () => setAdding(true),
    cancel,
    commit: () => {
      const item = toItem()
      if (!item) return
      onAdd(item)
      cancel()
    },
    pending: adding ? toItem() : null,
  }
}

type BatchFormState = ReturnType<typeof useBatchForm>

function BatchList({
  title,
  items,
  onRemove,
  state,
  addLabel,
  expiryNote,
}: {
  title: string
  items: WizardBatch[]
  onRemove: (id: string) => void
  state: BatchFormState
  addLabel: string
  expiryNote?: string
}) {
  const { adding, form, setForm } = state

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink">{title}</p>
      <div className="overflow-hidden rounded-lg border border-hairline">
        {items.length === 0 && !adding && (
          <p className="border-b border-hairline px-4 py-3 text-center text-sm text-ink-mute">Inget tillagt än.</p>
        )}

        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between border-b border-hairline px-4 py-3 last:border-0"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center">
                <span className="text-sm font-semibold text-ink">{item.label}</span>
                <span className="mx-2 text-ink-mute">&ndash;</span>
                <span className="text-sm text-ink-mute">
                  {item.count} {item.count === 1 ? "dag" : "dagar"}
                </span>
              </p>
              {item.expiryDate && (
                <p className="text-xs text-warn">
                  Går ut {format(parseISO(item.expiryDate), "d MMM yyyy", { locale: sv })}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onRemove(item.id)}
              aria-label={`Ta bort ${item.label}`}
              className="ml-3 shrink-0"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}

        {adding && (
          <form
            className="flex flex-col gap-2 px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault()
              state.commit()
            }}
          >
            <div>
              <label className="mb-1 block text-xs text-ink-mute">
                Beskrivning
                <Input
                  autoFocus
                  type="text"
                  placeholder="T.ex. 2024"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  className="mt-1 text-ink"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="mb-1 text-xs text-ink-mute">Dagar</p>
                <Stepper
                  label={`Dagar i ${title.toLowerCase()}`}
                  value={form.count}
                  min={1}
                  max={99}
                  onChange={(v) => setForm({ ...form, count: v })}
                  className="origin-left scale-90"
                />
              </div>
              <div className="flex-1">
                <p className="mb-1 text-xs text-ink-mute">Utgångsdatum (valfritt)</p>
                <DatePicker
                  label="Utgångsdatum"
                  value={form.expiryDate || null}
                  onChange={(v) => setForm({ ...form, expiryDate: v ?? "" })}
                />
              </div>
            </div>
            {expiryNote && <p className="text-xs text-ink-mute">{expiryNote}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={state.cancel}>
                Avbryt
              </Button>
              <Button type="submit" size="sm" disabled={!form.label.trim()}>
                Lägg till
              </Button>
            </div>
          </form>
        )}

        {!adding && (
          <Button
            variant="ghost"
            onClick={state.start}
            className="h-auto w-full justify-center gap-2 rounded-none bg-bg-sunk px-4 py-3"
          >
            <span aria-hidden className="text-base leading-none">+</span>
            {addLabel}
          </Button>
        )}
      </div>
    </div>
  )
}

export function StepCarryover({ data, onUpdate, ref }: StepProps & { ref?: Ref<CarryoverHandle> }) {
  const stored = useBatchForm((item) => onUpdate({ storedBatches: [...data.storedBatches, item] }))
  const extra = useBatchForm((item) => onUpdate({ extraBatches: [...data.extraBatches, item] }))

  useImperativeHandle(ref, () => ({
    collect: () => ({
      storedBatches: stored.pending ? [...data.storedBatches, stored.pending] : data.storedBatches,
      extraBatches: extra.pending ? [...data.extraBatches, extra.pending] : data.extraBatches,
    }),
  }))

  return (
    <StepShell
      title="Sparade och extra dagar"
      description="Sparade dagar från tidigare år och extra dagar från din arbetsgivare. Valfritt, och du kan lägga till fler senare."
    >
      <div className="space-y-6">
        <BatchList
          title="Sparade dagar från tidigare år"
          items={data.storedBatches}
          onRemove={(id) => onUpdate({ storedBatches: data.storedBatches.filter((b) => b.id !== id) })}
          state={stored}
          addLabel="Lägg till sparade dagar"
          expiryNote="Standard enligt kollektivavtal är att sparade dagar går ut 5 år efter intjänande."
        />
        <BatchList
          title="Extra semesterdagar"
          items={data.extraBatches}
          onRemove={(id) => onUpdate({ extraBatches: data.extraBatches.filter((b) => b.id !== id) })}
          state={extra}
          addLabel="Lägg till extra semesterdagar"
        />
      </div>
    </StepShell>
  )
}
