"use client"

import { useMemo, useState, useTransition } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { DateRangePicker } from "@/components/ui/date-picker"
import { planRangeAction } from "@/actions/planned-days"
import type { DayClassifier } from "@/lib/day-calendar"
import { formatDateList } from "@/lib/blocked-pools"
import type { PoolExpiry } from "@/lib/pool-expiry"
import { dayWord } from "@/lib/planning-view"
import { Alert } from "@/components/ui/alert"
import type { PoolBreakdown, PoolType } from "./heatmap-context"
import { MAX_RANGE_DAYS, previewRange, rangeInsideWindow, weekdayCostFn } from "./plan-preview"
import { DeductionNote, PlanPoolTiles } from "./plan-pool-tiles"
import { overdrawText, planButtonLabel } from "./plan-summary"
import { RangeResult, type RangeResultProps } from "./range-result"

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
  /** When stored and extra days expire, shown on their tiles. */
  expiries?: PoolExpiry[]
  /** Names the accrual year the Normal figure counts, e.g. "Semesterår 2026/27". */
  balanceLabel?: string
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
  expiries,
  balanceLabel,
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

  const validRange = preview.calendarDays > 0 && !preview.tooLong
  const status: RangeResultProps["status"] = !validRange ? "empty" : outsideWindow ? "outside" : isOverdraw ? "overdraw" : "ok"
  const extraHint = poolTypesAvailable.includes("extra") && !selectedPools.includes("extra") && poolBreakdown.extra > 0
  const windowText = balanceWindow
    ? `Saldot gäller ${formatDateList([balanceWindow.start])} – ${formatDateList([balanceWindow.end])}. Kontrolleras när du sparar.`
    : undefined

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        title="Lägg till ett datumintervall"
        subtitle="Planera semester"
        description={`Helger och röda dagar räknas inte. Högst ${MAX_RANGE_DAYS} dagar.`}
        descriptionClassName="max-[400px]:hidden"
        className="w-[520px]"
      >
        <div className="space-y-4">
          <Field>
            <FieldLabel>Datum</FieldLabel>
            <DateRangePicker
              label="Datumintervall"
              size="field"
              from={from || null}
              to={to || null}
              markedDates={plannedDates}
              hint={validRange ? `${preview.calendarDays} ${dayWord(preview.calendarDays)}` : undefined}
              onChange={(f, t) => {
                setFrom(f ?? "")
                setTo(t ?? "")
              }}
            />
          </Field>

          <RangeResult
            status={status}
            newCost={preview.newCost}
            alreadyPlanned={preview.alreadyPlanned}
            remainingAfter={checkable && validRange ? remainingAfter : null}
            windowText={windowText}
          />

          {preview.tooLong && (
            <Alert title="Intervallet är för långt">
              Intervallet är {preview.calendarDays} dagar. Det får vara högst {MAX_RANGE_DAYS} dagar.
            </Alert>
          )}
          {isOverdraw && (
            <Alert title="Inte tillräckligt med dagar">
              {overdrawText(preview.newCost, totalSelectedRemaining, selectedPools, extraHint)}
            </Alert>
          )}

          <div>
            <p id="plan-deduct-from" className="mb-1.5 text-xs font-medium text-ink-mute">
              Dra från
            </p>
            <PlanPoolTiles
              selected={selectedPools}
              usable={usable}
              available={poolTypesAvailable}
              breakdown={poolBreakdown}
              onToggle={togglePool}
              expiries={expiries}
              normalNote={balanceLabel}
            />
            <DeductionNote selected={selectedPools} />
          </div>

          <Field>
            <FieldLabel>Etikett (valfritt)</FieldLabel>
            <Input
              type="text"
              placeholder="t.ex. Sommarsemester"
              value={label}
              maxLength={60}
              onChange={(e) => setLabel(e.target.value)}
              className="h-10 w-full text-sm"
            />
          </Field>
        </div>

        {serverError && (
          <p role="alert" className="mt-4 text-xs font-semibold text-warn">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="ghost" size="lg" onClick={() => handleOpenChange(false)}>
            Avbryt
          </Button>
          <Button size="lg" rounded="pill" onClick={handleConfirm} disabled={!canConfirm} className="px-5">
            {isPending ? "Sparar…" : planButtonLabel(preview.newCost, preview.chargeableDays > 0)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
