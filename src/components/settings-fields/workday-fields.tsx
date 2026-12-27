import { InlineError } from "@/components/ui/inline-error"
import { useCopy } from "@/lib/copy/provider"
import { weekdayInitial } from "@/lib/day-labels"
import { WEEKDAYS } from "@/lib/planner-constants"
import { Section, type FieldsProps } from "./section"

export function WorkdayFields({ draft, onChange, title, help }: FieldsProps & { title: string; help?: string }) {
  const copy = useCopy()
  const toggle = (day: number) =>
    onChange({
      ...draft,
      workingDays: draft.workingDays.includes(day) ? draft.workingDays.filter((d) => d !== day) : [...draft.workingDays, day],
    })
  return (
    <Section title={title} help={help}>
      <div role="group" aria-label={copy.settings.workdays} className="mt-3 grid max-w-[400px] grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => (
          <button
            key={day}
            type="button"
            aria-label={copy.weekdays[day]}
            aria-pressed={draft.workingDays.includes(day)}
            onClick={() => toggle(day)}
            className="aspect-square rounded-[18%] bg-field font-medium text-ink-mute transition-colors aria-pressed:bg-ink aria-pressed:text-bg"
          >
            {weekdayInitial(copy, day)}
          </button>
        ))}
      </div>
      {draft.workingDays.length === 0 && <InlineError className="mt-3">{copy.settings.noWorkdays}</InlineError>}
    </Section>
  )
}
