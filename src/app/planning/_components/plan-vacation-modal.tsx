"use client"

import { useMemo, useState, useTransition } from "react"
import { Check } from "lucide-react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { DateRangePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"
import { planRangeAction } from "@/actions/planned-days"
import type { DayClassifier } from "@/lib/day-calendar"
import { formatDateList } from "@/lib/blocked-pools"
import { POOL_LABELS } from "@/lib/planning-utils"
import { formatDays } from "@/lib/planning-view"
import type { PoolBreakdown, PoolType } from "./heatmap-context"
import { MAX_RANGE_DAYS, previewRange, rangeInsideWindow, weekdayCostFn } from "./plan-preview"

interface PlanVacationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  poolTypesAvailable: PoolType[]
  poolBreakdown: PoolBreakdown
  workingDays: number[]
  holidayDates: string[]
  onSaved: (saved: Array<{ date: string; poolId: string }>, label: string | null) => void
  /**
   * Shared day classifier (`createDayClassifier(settings, holidays)`). With it the preview charges exactly
   * like the server (half-day eves, full-day-off eves). Without it the preview counts working weekdays that
   * are not holidays.
   */
  classify?: DayClassifier
  /** Dates that already have a planned day; they cost nothing extra and are left out of the preview cost. */
  plannedDates?: string[]
  /**
   * The accrual window `poolBreakdown.normal` refers to. Ranges outside it are not checked in the browser
   * (the server decides); inside it, too few days blocks saving.
   */
  balanceWindow?: { start: string; end: string }
}

// Deduction priority order: stored → normal → extra
const PRIORITY_ORDER: PoolType[] = ["stored", "normal", "extra"]
const SAVE_FAILED = "Det gick inte att spara. Försök igen."

export function PlanVacationModal({
  open,
  onOpenChange,
  poolTypesAvailable,
  poolBreakdown,
  workingDays,
  holidayDates,
  onSaved,
  classify,
  plannedDates,
  balanceWindow,
}: PlanVacationModalProps) {
  const [isPending, startTransition] = useTransition()

  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [label, setLabel] = useState("")
  const [serverError, setServerError] = useState<string | null>(null)
  /** The user's own pool choice; null until they touch a chip. The effective selection is derived from the balances. */
  const [override, setOverride] = useState<PoolType[] | null>(null)

  const usable = useMemo(
    () => PRIORITY_ORDER.filter((p) => poolBreakdown[p] > 0 && poolTypesAvailable.includes(p)),
    [poolBreakdown, poolTypesAvailable],
  )
  const selectedPools = useMemo(() => {
    const chosen = override ? usable.filter((p) => override.includes(p)) : usable
    return chosen.length > 0 ? chosen : usable.slice(0, 1)
  }, [override, usable])

  const planned = useMemo(() => new Set(plannedDates ?? []), [plannedDates])
  const costFn = useMemo(
    () => (classify ? (d: string) => classify(d).cost : weekdayCostFn(workingDays, holidayDates)),
    [classify, workingDays, holidayDates],
  )
  const preview = useMemo(() => previewRange(from, to, costFn, planned), [from, to, costFn, planned])

  const totalSelectedRemaining = selectedPools.reduce((sum, p) => sum + poolBreakdown[p], 0)
  const checkable = rangeInsideWindow(from, to, balanceWindow)
  const remainingAfter = +(totalSelectedRemaining - preview.newCost).toFixed(1)
  const isOverdraw = checkable && preview.newCost > 0 && remainingAfter < 0
  const outsideWindow = !!balanceWindow && !!from && !!to && !checkable && !preview.tooLong

  const canConfirm = !isOverdraw && !preview.tooLong && preview.chargeableDays > 0 && selectedPools.length > 0 && !isPending

  function togglePool(pool: PoolType) {
    const next = selectedPools.includes(pool) ? selectedPools.filter((p) => p !== pool) : [...selectedPools, pool]
    if (next.length > 0) setOverride(next)
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setFrom("")
      setTo("")
      setLabel("")
      setOverride(null)
      setServerError(null)
    }
    onOpenChange(next)
  }

  function handleConfirm() {
    if (selectedPools.length === 0) return
    setServerError(null)
    startTransition(async () => {
      try {
        const trimmedLabel = label.trim() || null
        const result = await planRangeAction({
          from,
          to,
          poolTypes: selectedPools,
          label: trimmedLabel,
        })
        if ("error" in result) {
          setServerError(result.error)
          return
        }
        onSaved(result.planned, trimmedLabel)
        handleOpenChange(false)
      } catch {
        setServerError(SAVE_FAILED)
      }
    })
  }

  const summary = preview.tooLong
    ? null
    : [
        `${formatDays(preview.chargeableDays)} arbetsdagar${
          preview.alreadyPlanned > 0 ? ` (${preview.alreadyPlanned} redan planerade)` : ""
        }`,
        checkable ? `${formatDays(remainingAfter)} kvar efter` : null,
      ]
        .filter(Boolean)
        .join(" · ")

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        title="Lägg till ett datumintervall"
        subtitle="Planera semester"
        description={`Välj ett intervall på högst ${MAX_RANGE_DAYS} dagar. Helger och röda dagar räknas inte.`}
        className="w-[520px]"
      >
        <div className="space-y-4">
          <Field>
            <FieldLabel>Datumintervall</FieldLabel>
            <DateRangePicker
              label="Datumintervall"
              from={from || null}
              to={to || null}
              onChange={(f, t) => {
                setFrom(f ?? "")
                setTo(t ?? "")
              }}
            />
          </Field>

          <Field>
            <FieldLabel>Etikett</FieldLabel>
            <Input
              type="text"
              placeholder="t.ex. Sommarsemester"
              value={label}
              maxLength={60}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full"
            />
          </Field>

          <div role="group" aria-labelledby="plan-deduct-from">
            <p id="plan-deduct-from" className="mb-2 text-sm font-medium text-ink-mute">
              Dra från
            </p>
            <div className="flex flex-col gap-2">
              {PRIORITY_ORDER.map((pool) => {
                const isSelected = selectedPools.includes(pool)
                const unavailable = !usable.includes(pool)
                const isLastSelected = isSelected && selectedPools.length === 1
                const hint = unavailable
                  ? !poolTypesAvailable.includes(pool)
                    ? "Finns inte"
                    : "Inga dagar kvar"
                  : isLastSelected && usable.length > 1
                    ? "Minst en pool måste vara vald"
                    : null
                return (
                  <button
                    key={pool}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-disabled={unavailable || isLastSelected || undefined}
                    disabled={unavailable}
                    title={hint ?? undefined}
                    onClick={() => !isLastSelected && togglePool(pool)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
                      isSelected ? "border-accent/40 bg-accent-soft" : "border-hairline bg-surface hover:border-hairline-strong",
                      unavailable && "cursor-not-allowed opacity-40",
                      isLastSelected && "cursor-default",
                    )}
                  >
                    <span className="text-sm font-medium whitespace-nowrap text-ink">
                      {POOL_LABELS[pool]}
                      <span className="ml-2 text-xs font-normal tabular-nums text-ink-mute">
                        {formatDays(poolBreakdown[pool])} kvar
                      </span>
                      {hint && <span className="ml-2 text-xs font-normal text-ink-mute">· {hint}</span>}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "ml-4 flex size-5 flex-shrink-0 items-center justify-center rounded border transition-colors",
                        isSelected ? "border-accent bg-accent" : "border-hairline-strong bg-surface",
                      )}
                    >
                      {isSelected && <Check className="size-3 stroke-[3] text-on" />}
                    </span>
                  </button>
                )
              })}
            </div>

            {preview.tooLong && (
              <p role="alert" className="mt-2 text-xs font-medium text-warn">
                Intervallet är {preview.calendarDays} dagar. Det får vara högst {MAX_RANGE_DAYS} dagar.
              </p>
            )}
            {isOverdraw && (
              <p role="alert" className="mt-2 text-xs font-medium text-warn">
                Inte tillräckligt med dagar. Du behöver {formatDays(preview.newCost)} men det finns bara{" "}
                {formatDays(totalSelectedRemaining)} kvar i valda pooler.
              </p>
            )}
            {outsideWindow && balanceWindow && (
              <p className="mt-2 text-xs text-ink-mute">
                Saldot gäller semesteråret {formatDateList([balanceWindow.start])} till {formatDateList([balanceWindow.end])}.
                För den här perioden kontrolleras det när du sparar.
              </p>
            )}
            {serverError && (
              <p role="alert" className="mt-2 text-xs font-medium text-warn">
                {serverError}
              </p>
            )}
          </div>

          {summary && (
            <p className={cn("text-sm tabular-nums", isOverdraw ? "text-warn" : "text-ink-mute")} aria-live="polite">
              {summary}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            Avbryt
          </Button>
          <Button rounded="pill" onClick={handleConfirm} disabled={!canConfirm} className="shadow-sh-1">
            {isPending ? "Sparar…" : "Spara"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
