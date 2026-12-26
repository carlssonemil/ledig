"use client"

import { useRef, useState } from "react"
import type { PlanRangeInput } from "@/actions/planned-days"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions, type FinalFocus } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { InlineError } from "@/components/ui/inline-error"
import { KindTile } from "@/components/ui/kind-tile"
import { TextField } from "@/components/ui/text-field"
import type { DayMark, MonthRange, PoolType } from "@/lib/day-map"
import { markAction } from "@/lib/day-marks"
import { expiringGoFirst, kindsWithDaysLeft, PLAN_ORDER, usableFrom } from "@/lib/pool-rules"
import { leftFor, planHeadline, previewPlan } from "@/lib/plan-preview"
import { suggestVacations, type Suggestion } from "@/lib/suggestions"
import { useSubmit } from "@/lib/use-submit"
import { MAX_LABEL_LENGTH } from "@/lib/validation"
import { countDays, KIND_WORDS, KINDS, longDate, shortDate } from "@/lib/year-copy"
import type { YearData } from "@/lib/year-data-loader"
import { DatePicker, type PickedRange } from "./date-picker"
import { SuggestionIcon, SuggestionList } from "./suggestion-list"

const FIRST_LENGTH = "En vecka"

export type PlanDialogProps = {
  open: boolean
  /** The day that was pressed in the calendar. */
  date: string | null
  /** The date to open the months on when no day was pressed. */
  start: string
  /** The first and last date on screen: suggestions are for that year. */
  shown: { startKey: string; endKey: string }
  data: YearData
  months: MonthRange[]
  todayKey: string
  onClose: () => void
  /** Both save, and resolve to an error text or null. */
  onPlan: (input: PlanRangeInput) => Promise<string | null>
  onMark: (date: string, kind: DayMark | null, done: string) => Promise<string | null>
  finalFocus?: FinalFocus
}

export function PlanDialog({ open, date, start, shown, data: latest, months, todayKey, onClose, onPlan, onMark, finalFocus }: PlanDialogProps) {
  // Kept as it was when the dialog opened, so that nothing jumps while it closes after saving.
  const [{ dayMap, pools, planned, settings }] = useState(latest)
  const [range, setRange] = useState<PickedRange | null>(date ? { from: date, to: null } : null)
  const [use, setUse] = useState<PoolType[]>([...KINDS])
  const [name, setName] = useState("")
  const { pending, error, submit } = useSubmit()
  /** The button that was pressed is the one that shows it. */
  const [marking, setMarking] = useState(false)

  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const input = range && { ...range, use, dayMap, pools, planned, accrual }
  const preview = input && previewPlan(input)
  const { title, detail } = planHeadline(preview, input)

  const [groups] = useState(() => suggestVacations({ data: latest, todayKey, ...shown }))
  const [listing, setListing] = useState(false)
  const [length, setLength] = useState(FIRST_LENGTH)
  /** The suggestion the picked days came from, until other days are picked. */
  const [suggested, setSuggested] = useState<Suggestion | null>(null)
  const headline = useRef<HTMLParagraphElement>(null)

  /** The calendar and the list replace each other, so focus goes to the headline, which stays. */
  const show = (list: boolean) => {
    setListing(list)
    headline.current?.focus()
  }
  /** Other days than the suggested ones: its name goes too, unless the user has changed it. */
  const pick = (next: PickedRange | null) => {
    setRange(next)
    setSuggested(null)
    if (suggested && name === suggested.name) setName("")
  }
  const pickSuggestion = (s: Suggestion) => {
    setRange({ from: s.from, to: s.to })
    setUse([...KINDS])
    setSuggested(s)
    if (!name.trim()) setName(s.name)
    show(false)
  }

  const left = leftFor(range, start, pools, planned, accrual)

  // Empty kinds are left out. A batch that only isn't valid on the picked days stays, so that nothing jumps.
  const withDays = kindsWithDaysLeft(pools, planned, todayKey, accrual)
  const kinds = KINDS.filter((k) => k === "normal" || withDays.has(k) || left[k] > 0)
  const goesFirst =
    use.includes("stored") && expiringGoFirst(pools, planned, range?.from ?? start, accrual)
      ? "Sparade dagar som går ut"
      : `${KIND_WORDS[PLAN_ORDER.find((k) => use.includes(k) && left[k] > 0) ?? "normal"].title} dagar`

  const tooFew = !!preview && preview.missing.length > 0
  const canSave = !!preview && preview.needed > 0 && !tooFew
  const single = range && range.to === null ? dayMap[range.from] : undefined
  const mark = single && !single.plannedId ? markAction(single) : null

  const toggle = (kind: PoolType) => {
    const next = use.includes(kind) ? use.filter((k) => k !== kind) : [...use, kind]
    if (next.some((k) => left[k] > 0)) setUse(next)
  }
  const detailOf = (kind: PoolType) => {
    if (left[kind] === 0) {
      const from = usableFrom(pools, planned, range?.to ?? range?.from ?? start, kind, accrual)
      return from ? `från ${shortDate(from)}` : "inga kvar"
    }
    if (!use.includes(kind)) return "används inte"
    const took = preview?.took[kind] ?? 0
    if (took > left[kind]) return `tar ${took}`
    return took > 0 ? `tar ${took} av ${left[kind]}` : `${left[kind]} kvar`
  }

  const save = () => {
    if (!range || !canSave || pending) return
    setMarking(false)
    void submit(() => onPlan({ from: range.from, to: range.to ?? range.from, poolTypes: use, label: name.trim() || null }))
  }

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title="Planera semester"
      hideTitle
      size="lg"
      finalFocus={finalFocus}
      footer={
        <div className="grid gap-3">
          {error && <InlineError>{error}</InlineError>}
          <DialogActions
            left={
              mark && range && (
                <Button
                  variant="soft"
                  className="px-2.5 sm:px-4"
                  pending={pending && marking}
                  disabled={pending}
                  onClick={() => {
                    setMarking(true)
                    void submit(() => onMark(range.from, mark.kind, `${longDate(range.from)} ${mark.done}.`))
                  }}
                >
                  {mark.label}
                </Button>
              )
            }
          >
            <Button variant="quiet" className="px-2.5 sm:px-3.5" disabled={pending} onClick={onClose}>Avbryt</Button>
            <Button className="px-4 sm:px-5" pending={pending && !marking} disabled={!canSave || pending} onClick={save}>
              {canSave ? `Planera ${countDays(preview.needed)}` : "Planera"}
            </Button>
          </DialogActions>
        </div>
      }
    >
      <div className="grid gap-[18px]">
        <div className="grid items-center gap-3.5 sm:flex sm:justify-between sm:gap-6">
          <div aria-live="polite">
            <p ref={headline} tabIndex={-1} className={cn("text-xl leading-[1.3] font-semibold tracking-[-0.03em]", tooFew && "text-error")}>
              {listing ? "Förslag på ledighet" : title}
            </p>
            <p className="mt-0.5 text-[15px] text-ink-mute">
              {listing ? "Tryck på ett förslag för att fylla i dagarna." : detail}
              {!listing && suggested && (
                <>
                  {" "}
                  <button type="button" disabled={pending} className="underline underline-offset-3 hover:text-ink" onClick={() => { pick(null); show(true) }}>
                    Andra förslag
                  </button>
                </>
              )}
            </p>
          </div>
          {listing ? (
            <Button variant="soft" className="px-4" onClick={() => show(false)}>Visa kalendern</Button>
          ) : (
            groups.length > 0 && !range && (
              <Button variant="soft" className="px-4" onClick={() => show(true)}>
                <SuggestionIcon />
                Visa förslag
              </Button>
            )
          )}
        </div>
        {listing ? (
          <SuggestionList groups={groups} length={length} dayMap={dayMap} onLength={setLength} onPick={pickSuggestion} />
        ) : (
          <>
            <DatePicker months={months} start={suggested?.from ?? date ?? start} dayMap={dayMap} todayKey={todayKey} range={range} preview={preview} onChange={pick} />
            <div>
              <div role="group" aria-label="Vilka dagar som får användas" className="grid auto-cols-fr grid-flow-col gap-1.5">
                {kinds.map((kind) => (
                  <KindTile
                    key={kind}
                    pool={kind}
                    faded
                    checked={use.includes(kind) && left[kind] > 0}
                    disabled={left[kind] === 0}
                    detail={detailOf(kind)}
                    onClick={() => toggle(kind)}
                  />
                ))}
              </div>
              {kinds.length > 1 && (
                <p className="mt-[9px] text-sm text-ink-mute">
                  {goesFirst} används först. Tryck på en typ för att hoppa över den.
                </p>
              )}
            </div>
            <TextField
              label="Namn (valfritt)"
              placeholder="Till exempel Midsommar"
              autoComplete="off"
              maxLength={MAX_LABEL_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
          </>
        )}
      </div>
    </Dialog>
  )
}
