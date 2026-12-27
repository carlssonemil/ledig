import { ChevronRight } from "lucide-react"
import { columnOf } from "@/components/months"
import { Segmented } from "@/components/ui/segmented"
import { useCopy } from "@/lib/copy/provider"
import { eachDay } from "@/lib/date-key"
import { dayClassName, dayLook, weekdayInitial } from "@/lib/day-labels"
import type { DayMap } from "@/lib/day-map"
import { WEEKDAYS } from "@/lib/planner-constants"
import type { Suggestion, SuggestionGroup, SuggestionLength } from "@/lib/suggestions"
import { cn } from "@/lib/utils"

/** Vacation days around a red day: what a suggestion is. */
export function SuggestionIcon() {
  return (
    <span aria-hidden className="kind-normal flex gap-0.5">
      {["bg-(--kind)", "bg-(--kind)", "bg-ink-mute/55", "bg-(--kind)"].map((colour, i) => (
        <i key={i} className={cn("size-[7px] rounded-[2px]", colour)} />
      ))}
    </span>
  )
}

/** The days off as they look in the year, Monday to Sunday. */
function SmallCalendar({ suggestion: { start, end, picks }, dayMap }: { suggestion: Suggestion; dayMap: DayMap }) {
  const copy = useCopy()
  return (
    <span aria-hidden className="grid grid-cols-7 gap-[3px] max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1">
      {/* On a phone the letters stand on the same line as the name beside them. */}
      {WEEKDAYS.map((d) => (
        <span key={d} className="text-center text-[11px] text-ink-mute max-sm:pt-[1.5px] max-sm:leading-5 sm:pb-0.5">{weekdayInitial(copy, d)}</span>
      ))}
      {eachDay(start, end).map((date) => (
        <span
          key={date}
          className={cn(dayClassName(picks[date] ?? dayLook(dayMap[date]), { today: false, past: false }), "text-[11.5px]")}
          style={date === start ? { gridColumnStart: columnOf(date) } : undefined}
        >
          {Number(date.slice(8))}
        </span>
      ))}
    </span>
  )
}

/** Suggested vacations of one length at a time, as cards to press. On a phone the text is beside the calendar. */
export function SuggestionList({ groups, length, dayMap, onLength, onPick }: {
  groups: SuggestionGroup[]
  /** The group on show. */
  length: SuggestionLength
  dayMap: DayMap
  onLength: (length: SuggestionLength) => void
  onPick: (suggestion: Suggestion) => void
}) {
  const copy = useCopy()
  const say = copy.plan
  const shown = groups.find((g) => g.length === length) ?? groups[0]
  return (
    <div className="grid gap-3">
      {groups.length > 1 && (
        <Segmented label={say.howLong} value={shown.length} options={groups.map((g) => ({ value: g.length, label: say.lengths[g.length] }))} onChange={onLength} />
      )}
      <ul className="grid gap-2 sm:grid-cols-3 sm:gap-2.5">
        {shown.suggestions.map((s) => {
          const lines = [copy.occasion(s.name), copy.dateSpan(s.from, s.to), say.daysOff(s.daysOff), copy.vacationDays(s.cost)]
          return (
            <li key={s.from}>
              <button
                type="button"
                aria-label={lines.join(", ")}
                onClick={() => onPick(s)}
                className="group grid h-full w-full grid-cols-[148px_minmax(0,1fr)] grid-rows-[auto_1fr] items-start gap-x-2 gap-y-1.5 rounded-lg bg-field p-3.5 text-left text-sm transition-[background-color,scale] hover:bg-[color-mix(in_srgb,var(--field)_88%,var(--ink))] active:scale-[0.97] sm:flex sm:flex-col sm:items-stretch sm:gap-3"
              >
                <span>
                  <span className="flex items-center gap-0.5 text-[15px] leading-5 font-semibold tracking-[-0.025em]">
                    {lines[0]}
                    <ChevronRight aria-hidden strokeWidth={2.4} className="size-[15px] shrink-0 text-ink-mute transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-ink" />
                  </span>
                  <span className="block text-ink-mute">{lines[1]}</span>
                </span>
                <SmallCalendar suggestion={s} dayMap={dayMap} />
                <span className="sm:mt-auto">
                  <span className="block text-[15px] font-semibold tracking-[-0.025em]">{lines[2]}</span>
                  <span className="block text-ink-mute">{lines[3]}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
