import { ChevronLeft, ChevronRight } from "lucide-react"
import { Legend } from "@/components/legend"
import { Button } from "@/components/ui/button"
import type { AccrualWindow, Balance } from "@/lib/pool-rules"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"
import { normalDaysNote } from "@/lib/year-copy"
import type { ViewMode } from "@/lib/year-window"

const VIEWS: Array<{ value: ViewMode; label: string }> = [
  { value: "accrual", label: "Semesterår" },
  { value: "calendar", label: "Kalenderår" },
]

/** The year with its arrows, and the legend with days left. */
export function CalendarBar({ title, year, view, ownVacationYear, balance, balanceWindow, eves, halfDays, onStep, onView }: {
  title: string
  year: number
  view: ViewMode
  /** The vacation year isn't the calendar year, so there are two ways to show a year. */
  ownVacationYear: boolean
  balance: Balance
  balanceWindow: AccrualWindow
  eves: boolean
  halfDays: boolean
  onStep: (by: 1 | -1) => void
  onView: (view: ViewMode) => void
}) {
  const arrows = (
    <div className="flex w-full items-center gap-0.5 sm:w-auto">
      <h2 aria-live="polite" className="mr-auto text-[22px] sm:mr-1.5">{title}</h2>
      <Button variant="icon" className="size-9 [&_svg]:size-[18px]" aria-label="Föregående år" disabled={year <= MIN_YEAR} onClick={() => onStep(-1)}>
        <ChevronLeft aria-hidden />
      </Button>
      <Button variant="icon" className="size-9 [&_svg]:size-[18px]" aria-label="Nästa år" disabled={year >= MAX_YEAR} onClick={() => onStep(1)}>
        <ChevronRight aria-hidden />
      </Button>
    </div>
  )
  const legend = <Legend balance={balance} eves={eves} halfDays={halfDays} />

  if (!ownVacationYear) {
    return <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 sm:mb-6">{arrows}{legend}</div>
  }
  return (
    <div className="mb-5 grid gap-4 sm:mb-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {arrows}
        <div role="group" aria-label="Visa" className="flex gap-5 sm:ml-auto">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              aria-pressed={v.value === view}
              onClick={() => onView(v.value)}
              className="group h-9 text-[15px] font-medium text-ink-mute hover:text-ink aria-pressed:text-ink"
            >
              <span className="border-b-2 border-transparent pb-[3px] group-aria-pressed:border-ink">{v.label}</span>
            </button>
          ))}
        </div>
      </div>
      {legend}
      {view === "calendar" && <p className="-mt-1.5 text-sm text-ink-mute">{normalDaysNote(balanceWindow)}</p>}
    </div>
  )
}
