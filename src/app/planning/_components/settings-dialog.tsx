"use client"

import { useState } from "react"
import { BatchFields } from "@/components/settings-fields/batch-fields"
import { HalfDayFields } from "@/components/settings-fields/half-day-fields"
import { WorkdayFields } from "@/components/settings-fields/workday-fields"
import { YearFields } from "@/components/settings-fields/year-fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { useCopy } from "@/lib/copy/provider"
import type { SettingsInput, SettingsProblem } from "@/lib/settings-check"
import { draftFrom } from "@/lib/settings-draft"
import type { YearData } from "@/lib/year-data-loader"

export type SettingsDialogProps = {
  open: boolean
  data: YearData
  todayKey: string
  onClose: () => void
  /** Saves everything. Resolves to what went wrong, or null. */
  onSave: (input: SettingsInput) => Promise<SettingsProblem | null>
  finalFocus?: FinalFocus
}

export function SettingsDialog({ open, data: latest, todayKey, onClose, onSave, finalFocus }: SettingsDialogProps) {
  const copy = useCopy()
  const say = copy.settings
  // Kept as it was when the dialog opened, so that nothing jumps while it closes after saving.
  const [{ settings, pools, planned }] = useState(latest)
  const [initial] = useState(() => draftFrom(settings, pools, planned, todayKey))
  const [draft, setDraft] = useState(initial)
  const [problem, setProblem] = useState<SettingsProblem | null>(null)
  const [pending, setPending] = useState(false)
  /** Asked to close with changes that aren't saved. */
  const [asking, setAsking] = useState(false)

  const change = (next: SettingsInput) => {
    setDraft(next)
    setProblem(null)
    setAsking(false)
  }
  const close = () => {
    if (pending) return
    if (JSON.stringify(draft) === JSON.stringify(initial)) onClose()
    else setAsking(true)
  }
  const save = async () => {
    setPending(true)
    setProblem(null)
    const found = await onSave(draft)
    if (!found) return
    setProblem(found)
    setPending(false)
  }

  const fields = { draft, onChange: change, current: { pools, planned, settings }, todayKey, problem }
  // A problem with a batch is shown at that batch, as long as it's still in the list.
  const elsewhere = problem && !draft.batches.some((b) => b.id !== null && b.id === problem.batchId)

  return (
    <Dialog
      open={open}
      onClose={close}
      title={say.title}
      size="md"
      finalFocus={finalFocus}
      footer={
        asking ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="font-medium">{say.discard}</p>
            <div className="ml-auto flex gap-1.5">
              <Button variant="quiet" onClick={onClose}>{say.discardYes}</Button>
              <Button autoFocus onClick={() => setAsking(false)}>{say.discardNo}</Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            {elsewhere && <InlineError>{problem.error}</InlineError>}
            <DialogActions>
              <Button variant="quiet" disabled={pending} onClick={close}>{copy.cancel}</Button>
              <Button pending={pending} disabled={draft.workingDays.length === 0} onClick={() => void save()}>{copy.save}</Button>
            </DialogActions>
          </div>
        )
      }
    >
      <div className="-mt-5">
        <YearFields title={copy.vacationDaysTitle} {...fields} />
        <BatchFields title={say.batches} autoSave {...fields} />
        <WorkdayFields title={say.workdays} {...fields} />
        <HalfDayFields {...fields} />
      </div>
    </Dialog>
  )
}
