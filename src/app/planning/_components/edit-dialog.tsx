"use client"

import { useState } from "react"
import { Tooltip } from "@base-ui/react/tooltip"
import { Trash2 } from "lucide-react"
import { createDayTooltip, DAY_TOOLTIP_DELAY, DayTooltip } from "@/components/day-tooltip"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { InlineError } from "@/components/ui/inline-error"
import { KindTile } from "@/components/ui/kind-tile"
import { TextField } from "@/components/ui/text-field"
import { DOW_SHORT } from "@/lib/calendar-names"
import { dayOfWeek, eachDay } from "@/lib/date-key"
import { dayClassName, dayLabel, dayLines, dayLook } from "@/lib/day-labels"
import { isFree, type DayInfo } from "@/lib/day-map"
import { formatDays, UNNAMED, type Period } from "@/lib/planning-view"
import { WEEKDAYS } from "@/lib/planner-constants"
import { balanceOn } from "@/lib/pool-rules"
import { useSubmit } from "@/lib/use-submit"
import { cn } from "@/lib/utils"
import { MAX_LABEL_LENGTH } from "@/lib/validation"
import { cycleKind, moveEdge, partsOf, resolveVacationEdit, setAllKinds, type EditContext, type VacationDay } from "@/lib/vacation-edit"
import { countDays, KINDS, shortDate, splitNote } from "@/lib/year-copy"
import type { YearData } from "@/lib/year-data-loader"

const tip = createDayTooltip()

const dayText = (date: string) => `${DOW_SHORT[dayOfWeek(date)]} ${shortDate(date)}`

export type EditDialogProps = {
  open: boolean
  period: Period
  data: YearData
  todayKey: string
  onClose: () => void
  /** Saves the change (an empty `next` deletes). Resolves to an error text or null. */
  onSave: (expected: VacationDay[], next: VacationDay[], name: string | null) => Promise<string | null>
  finalFocus?: FinalFocus
}

export function EditDialog({ open, period, data: latest, todayKey, onClose, onSave, finalFocus }: EditDialogProps) {
  // Kept as it was when the dialog opened, so that nothing jumps while it closes after saving.
  const [data] = useState(latest)
  const { dayMap, pools, planned, settings } = data
  const [original] = useState<VacationDay[]>(() => {
    const own = new Set(period.dates)
    return planned.filter((p) => own.has(p.date)).map(({ date, poolType, label }) => ({ date, poolType, label }))
  })
  const [draft, setDraft] = useState(original)
  /** Days that have been pressed: they stay in the strip when they are removed, so that they can be put back. */
  const [touched, setTouched] = useState<string[]>([])
  const [name, setName] = useState(period.label ?? "")
  const { pending, error, submit } = useSubmit()
  /** The button that was pressed is the one that shows it. */
  const [removing, setRemoving] = useState(false)

  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const ctx: EditContext = { original, dayMap, pools, planned, accrual }
  const own = new Set(original.map((d) => d.date))
  const start = draft[0].date
  const end = draft[draft.length - 1].date

  const edge = (which: "start" | "end", by: 1 | -1, label: string) => {
    const next = moveEdge(draft, which, by, ctx)
    return (
      <Button variant="square" aria-label={label} disabled={!next || pending} onClick={() => next && setDraft(next)}>
        {by === 1 ? "+" : "−"}
      </Button>
    )
  }

  // Days left with the draft as it is now.
  const result = resolveVacationEdit({ planned, expected: original, next: draft, pools, accrual })
  const usage = [...planned.filter((p) => !own.has(p.date)), ...(result.ok ? result.write : [])]
  const left = balanceOn(pools, usage, start, accrual)

  // An empty kind is left out, unless this vacation uses it.
  const kinds = KINDS.filter((k) => k === "normal" || left[k] > 0 || [...original, ...draft].some((d) => d.poolType === k))
  const tiles = kinds.map((kind) => ({
    kind,
    next: setAllKinds(draft, kind, ctx),
    checked: draft.every((d) => d.poolType === kind),
  }))
  const someTile = tiles.some((t) => t.next)

  const kindOn = new Map(draft.map((d) => [d.date, d.poolType]))
  const shown = [...own, ...touched, ...kindOn.keys()].sort()
  const range = eachDay(shown[0], shown[shown.length - 1])
  const weekdays = WEEKDAYS.filter((w) => settings.workingDays.includes(w) || shown.some((d) => dayOfWeek(d) === w))
  /** The day as it would look with the draft saved. */
  const infoOf = (date: string): DayInfo => {
    const base = dayMap[date]
    const kind = kindOn.get(date)
    return { ...base, state: kind ?? base.baseState, plannedPoolType: kind, plannedLabel: null }
  }

  const split = splitNote(partsOf(draft, dayMap))
  const several = kinds.length > 1
  const pressHint = draft.length > 1 ? (several ? "byta typ eller ta bort" : "ta bort") : "byta typ"
  const canPress = several || draft.length > 1

  const label = name.trim() || null
  const save = () => {
    if (pending) return
    setRemoving(false)
    const same = label === period.label && JSON.stringify(draft) === JSON.stringify(original)
    if (same) return onClose()
    void submit(() => onSave(original, draft.map((d) => ({ ...d, label })), label))
  }

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title={`Ändra ${period.name === UNNAMED ? "ledighet" : period.name}`}
      hideTitle
      size="sm"
      finalFocus={finalFocus}
      footer={
        <div className="grid gap-3">
          {error && <InlineError>{error}</InlineError>}
          <DialogActions
            left={
              <Button
                variant="soft"
                className="px-4"
                pending={pending && removing}
                disabled={pending}
                onClick={() => {
                  setRemoving(true)
                  void submit(() => onSave(original, [], period.label))
                }}
              >
                <Trash2 aria-hidden />
                Ta bort allt
              </Button>
            }
          >
            <Button variant="quiet" disabled={pending} onClick={onClose}>Avbryt</Button>
            <Button pending={pending && !removing} disabled={pending} onClick={save}>Spara</Button>
          </DialogActions>
        </div>
      }
    >
      <div className="grid gap-[18px]">
        <TextField
          label="Namn"
          placeholder={UNNAMED}
          autoComplete="off"
          maxLength={MAX_LABEL_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />
        <div className="grid gap-1.5">
          {([["start", "Från", start, "Börja"], ["end", "Till", end, "Sluta"]] as const).map(([which, heading, date, verb]) => (
            <div key={which} role="group" aria-label={heading} className="grid min-h-11 grid-cols-[52px_40px_1fr_40px] items-center gap-1.5">
              <span className="text-ink-mute">{heading}</span>
              {edge(which, -1, `${verb} en dag tidigare`)}
              <b aria-live="polite" className="text-center font-semibold tracking-[-0.02em]">{dayText(date)}</b>
              {edge(which, 1, `${verb} en dag senare`)}
            </div>
          ))}
        </div>
        <div>
          <div className="day-strip grid gap-1" style={{ gridTemplateColumns: `repeat(${weekdays.length}, 1fr)` }}>
            {range
              .filter((date) => weekdays.includes(dayOfWeek(date)))
              .map((date, i) => {
                const info = infoOf(date)
                const className = dayClassName(dayLook(info), { today: false, past: false })
                const style = i === 0 ? { gridColumnStart: weekdays.indexOf(dayOfWeek(date)) + 1 } : undefined
                const text = dayLabel(date, info, todayKey)
                const removed = !kindOn.has(date)
                // Its place may have been given to another day.
                const stuck = removed ? cycleKind(draft, date, ctx) === draft : !canPress
                const hint = removed ? "lägg tillbaka" : pressHint
                return !removed || own.has(date) || !isFree(info) ? (
                  <button
                    key={date}
                    type="button"
                    className={cn(className, removed && "day--removed")}
                    style={style}
                    aria-label={[text, ...(removed ? ["borttagen"] : []), ...(stuck ? [] : [hint])].join(", ")}
                    aria-disabled={stuck || undefined}
                    disabled={pending}
                    onClick={() => {
                      if (stuck) return
                      setTouched([...touched, date])
                      setDraft(cycleKind(draft, date, ctx))
                    }}
                  >
                    {Number(date.slice(8))}
                  </button>
                ) : (
                  <Tooltip.Trigger
                    key={date}
                    handle={tip}
                    payload={dayLines(date, info)}
                    delay={DAY_TOOLTIP_DELAY}
                    disabled={!info.holidayName}
                    render={<span />}
                    className={className}
                    style={style}
                  >
                    {Number(date.slice(8))}
                  </Tooltip.Trigger>
                )
              })}
          </div>
          <DayTooltip handle={tip} />
          <p className="mt-[9px] text-sm text-ink-mute" aria-live="polite">
            <b className="font-semibold text-ink">{countDays(draft.length)}.</b>{split && ` ${split}`}{canPress && ` Tryck på en dag för att ${pressHint} den.`}
          </p>
        </div>
        {someTile && (
          <div role="group" aria-label="Byt alla dagar" className="grid auto-cols-fr grid-flow-col gap-1.5">
            {tiles.map(({ kind, next, checked }) => (
              <KindTile
                key={kind}
                pool={kind}
                checked={checked}
                disabled={!next || pending}
                detail={`${formatDays(left[kind])} kvar`}
                onClick={() => next && setDraft(next)}
              />
            ))}
          </div>
        )}
      </div>
    </Dialog>
  )
}
