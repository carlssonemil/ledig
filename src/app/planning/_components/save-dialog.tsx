"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { NumberField } from "@/components/ui/number-field"
import { TextField } from "@/components/ui/text-field"
import { roomIn, startDays, yearBatch, type Leftover } from "@/lib/saved-days"
import { useCopy } from "@/lib/copy/provider"
import { useSubmit } from "@/lib/use-submit"
import { yearTitle } from "@/lib/year-copy"
import type { YearData } from "@/lib/year-data-loader"

/** How many of a vacation year's normal days to save to the next one. */
export function SaveDialog({ open, year, from, data: latest, todayKey, onClose, onSave, finalFocus }: {
  open: boolean
  year: number
  /** What opened it, which decides the number it starts at. */
  from: "banner" | "list"
  data: YearData
  todayKey: string
  onClose: () => void
  /** Resolves to an error text, or null. */
  onSave: (to: Leftover) => Promise<string | null>
  finalFocus?: FinalFocus
}) {
  const copy = useCopy()
  // Kept as it was when the dialog opened, so that nothing jumps while it closes after saving.
  const [{ pools, planned, settings }] = useState(latest)
  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const title = (y: number) => yearTitle(y, "accrual", accrual)
  const made = yearBatch(year, accrual)
  const room = roomIn(year, { pools, planned, settings })
  const batch = pools.find((p) => p.savedFrom === year)
  const used = batch ? planned.filter((p) => p.poolId === batch.id).length : 0

  const [initial] = useState(() => ({
    days: startDays(year, from, { pools, planned, settings, todayKey }),
    expiryDate: (batch && batch.total > 0 ? batch.expiryDate : made.expiryDate) ?? "",
  }))
  const [days, setDays] = useState(initial.days)
  const [expiryDate, setExpiryDate] = useState(initial.expiryDate)
  const { pending, error, submit } = useSubmit()

  const save = () => {
    // The same as is saved now, so the number goes on following the year.
    if (batch?.followsYear && days === batch.total && expiryDate === initial.expiryDate) return onClose()
    void submit(() => onSave({ days, expiryDate: expiryDate || null, follows: false }))
  }

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title={copy.saveDays.title(title(year + 1))}
      size="md"
      finalFocus={finalFocus}
      footer={
        <div className="grid gap-3">
          {error && <InlineError>{error}</InlineError>}
          <DialogActions>
            <Button variant="quiet" disabled={pending} onClick={onClose}>{copy.cancel}</Button>
            <Button pending={pending} onClick={save}>{days === 0 ? copy.saveDays.none : copy.saveDays.submit(days)}</Button>
          </DialogActions>
        </div>
      }
    >
      <div className="grid gap-5">
        <p className="-mt-2 text-ink-mute">{copy.saveDays.room(room, title(year))}</p>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:gap-x-5">
          <div className="grid content-start gap-[7px]">
            <p aria-hidden className="text-[15px] font-medium">{copy.days}</p>
            <div className="flex h-[46px] items-center">
              <NumberField label={copy.days} value={days} min={used} max={Math.max(used, room)} onChange={setDays} />
            </div>
          </div>
          <TextField label={copy.expires} type="date" min={made.accrualDate} max="2100-12-31" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
        </div>
        {used > 0 && days <= used && <p className="-mt-2 text-sm text-ink-mute">{copy.saveDays.alreadyPlanned(used)}</p>}
        <p className="text-sm text-ink-mute">
          {copy.saveDays.law}
          {settings.autoSave && ` ${copy.saveDays.turnOff}`}
        </p>
      </div>
    </Dialog>
  )
}
