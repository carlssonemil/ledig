import { Menu } from "@base-ui/react/menu"
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { Legend } from "@/components/legend"
import { Button } from "@/components/ui/button"
import { useCopy } from "@/lib/copy/provider"
import type { Copy } from "@/lib/copy/sv"
import type { PoolType } from "@/lib/day-map"
import type { Accrual, AccrualWindow, Balance } from "@/lib/pool-rules"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"
import { viewSpan } from "@/lib/year-copy"
import { yearPhase } from "@/lib/year-end"
import { hasOwnVacationYear, yearAfterViewSwitch, type ViewMode } from "@/lib/year-window"

const VIEWS: readonly ViewMode[] = ["accrual", "calendar"]

/** The two ways to show a year, with the months each of them would show. */
export const viewChoices = (copy: Copy, year: number, view: ViewMode, accrual: Accrual, todayKey: string) =>
  VIEWS.map((v) => ({
    value: v,
    label: v === "accrual" ? copy.calendar.accrualYear : copy.calendar.calendarYear,
    span: viewSpan(copy, v === view ? year : yearAfterViewSwitch(year, view, v, accrual, todayKey), v, accrual),
  }))

/** The year with its arrows, and the legend with days left. */
export function CalendarBar({ title, year, view, accrual, todayKey, balance, balanceWindow, usedKinds, eves, halfDays, onStep, onView, onList }: {
  title: string
  year: number
  view: ViewMode
  accrual: Accrual
  todayKey: string
  balance: Balance
  balanceWindow: AccrualWindow
  /** The kinds planned in the year on screen. */
  usedKinds: readonly PoolType[]
  eves: boolean
  halfDays: boolean
  onStep: (by: 1 | -1) => void
  onView: (view: ViewMode) => void
  /** Goes to the list of vacations, which is far down on a phone. */
  onList: () => void
}) {
  const copy = useCopy()
  const say = copy.calendar
  // When the vacation year is the calendar year there is only one way to show it, and the title is just a title.
  const choices = hasOwnVacationYear(accrual) ? viewChoices(copy, year, view, accrual, todayKey) : null

  return (
    <div className="settle mb-5 grid gap-2 [--delay:40ms] sm:mb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="flex w-full items-center gap-0.5 sm:w-auto">
          <h2 aria-live="polite" className="mr-1.5 text-[22px]">
            {choices ? (
              <Menu.Root modal={false}>
                <Menu.Trigger className="-ml-2 flex h-9 items-center gap-1 rounded-md pr-1.5 pl-2 hover:bg-field data-popup-open:bg-field">
                  {title}
                  <span className="sr-only">, {(view === "accrual" ? say.accrualYear : say.calendarYear).toLowerCase()}</span>
                  <ChevronDown aria-hidden className="size-[18px] text-ink-mute" />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner align="start" sideOffset={8} collisionPadding={16} className="z-30">
                    <Menu.Popup className="w-[290px] max-w-[calc(100vw-32px)] rounded-banner bg-surface p-2 shadow-pop origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-settle outline-none data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0">
                      <Menu.RadioGroup aria-label={say.show} value={view} onValueChange={(v: ViewMode) => onView(v)}>
                        {choices.map((c) => (
                          <Menu.RadioItem
                            key={c.value}
                            value={c.value}
                            closeOnClick
                            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-[9px] outline-none data-highlighted:bg-field"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium">{c.label}</span>
                              <span className="block text-sm text-ink-mute">{c.span}</span>
                            </span>
                            <Menu.RadioItemIndicator>
                              <Check aria-hidden className="size-[18px]" />
                            </Menu.RadioItemIndicator>
                          </Menu.RadioItem>
                        ))}
                      </Menu.RadioGroup>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            ) : (
              title
            )}
          </h2>
          <Button variant="icon" className="size-9 [&_svg]:size-[18px]" aria-label={say.previousYear} disabled={year <= MIN_YEAR} onClick={() => onStep(-1)}>
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="icon" className="size-9 [&_svg]:size-[18px]" aria-label={say.nextYear} disabled={year >= MAX_YEAR} onClick={() => onStep(1)}>
            <ChevronRight aria-hidden />
          </Button>
          <Button variant="soft" className="ml-auto h-9 px-3 text-[15px] sm:hidden" onClick={onList}>
            {copy.year.list}
          </Button>
        </div>
        <Legend balance={balance} used={usedKinds} counts={yearPhase(balanceWindow, todayKey) !== "past"} eves={eves} halfDays={halfDays} />
      </div>
      {choices && view === "calendar" && <p className="text-sm text-ink-mute">{say.normalDays(balanceWindow.start, balanceWindow.end)}</p>}
    </div>
  )
}
