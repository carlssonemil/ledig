"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DEFAULT_WORKING_DAYS, WEEKDAYS } from "@/lib/planner-constants"
import type { StepProps } from "./wizard"
import { InlineError } from "@/components/ui/inline-error"

export function WorkingDaysSection({ data, onUpdate }: StepProps) {
  const toggleDay = (val: number) => {
    const next = data.workingDays.includes(val)
      ? data.workingDays.filter((d) => d !== val)
      : [...data.workingDays, val]
    onUpdate({ workingDays: next })
  }

  const isDefaultPattern =
    data.workingDays.length === DEFAULT_WORKING_DAYS.length &&
    DEFAULT_WORKING_DAYS.every((d) => data.workingDays.includes(d))
  const [open, setOpen] = useState(!isDefaultPattern)

  if (!open) {
    return (
      <Button variant="link" onClick={() => setOpen(true)} className="h-auto p-0 text-sm text-accent">
        Arbetar du andra dagar än måndag–fredag?
      </Button>
    )
  }

  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-ink">Arbetsdagar</h2>
      <p className="mb-3 text-sm text-ink-mute">
        Dagar som inte väljs här behandlas som lediga och kan inte markeras som semester.
      </p>
      <div role="group" aria-label="Arbetsdagar" className="flex flex-wrap gap-2">
        {WEEKDAYS.map(({ value, label }) => (
          <Button
            key={value}
            variant="toggle"
            rounded="pill"
            aria-pressed={data.workingDays.includes(value)}
            onClick={() => toggleDay(value)}
            className="h-auto px-4 py-1.5"
          >
            {label}
          </Button>
        ))}
      </div>
      {data.workingDays.length === 0 && (
        <InlineError className="mt-3 text-sm">
          Välj minst en arbetsdag för att fortsätta.
        </InlineError>
      )}
    </div>
  )
}
