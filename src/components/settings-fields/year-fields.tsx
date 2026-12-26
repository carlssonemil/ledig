import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { NumberField } from "@/components/ui/number-field"
import { Select } from "@/components/ui/select"
import { MONTH_NAMES } from "@/lib/calendar-names"
import { lowestDays, lowestNote } from "@/lib/settings-check"
import { changeStart, daysInAnyYear } from "@/lib/settings-draft"
import { MAX_ANNUAL_DAYS } from "@/lib/validation"
import { yearTitle } from "@/lib/year-copy"
import { Help, Row, Section, type FieldsProps } from "./section"

const MONTHS = MONTH_NAMES.map((name, i) => ({ value: i + 1, label: name.toLowerCase() }))

const START_SELECT = "h-[46px] w-full sm:h-[42px] sm:w-auto"

/** `oneNumber` starts with one number for all years, as in setup. Otherwise every row has its own. */
export function YearFields({ draft, onChange, current, todayKey, title, help, oneNumber = false }: FieldsProps & { title: string; help?: string; oneNumber?: boolean }) {
  const { annual } = draft
  const last = annual.length - 1
  const [together, setTogether] = useState(oneNumber && annual.every((r) => r.days === annual[0].days))
  const rows = useRef<HTMLDivElement>(null)
  /** The link goes away with this, so focus moves to the rows that take its place. */
  const split = () => {
    flushSync(() => setTogether(false))
    rows.current?.focus()
  }
  const days = Array.from({ length: daysInAnyYear(draft.accrualMonth) }, (_, i) => ({ value: i + 1, label: String(i + 1) }))

  const field = (index: number, name: string, label: string) => {
    const lowest = lowestDays(draft, index, current)
    return (
      <Row key={index}>
        <div>
          <p className="font-medium">{name}</p>
          {lowest > 0 && annual[index].days <= lowest && <Help>{lowestNote(draft, index, current)}</Help>}
          {together && (
            <button type="button" className="text-sm leading-[1.4] text-ink-mute underline underline-offset-3 hover:text-ink" onClick={split}>
              Annat antal i år
            </button>
          )}
        </div>
        <NumberField
          label={label}
          value={annual[index].days}
          min={index === last ? Math.max(1, lowest) : lowest} // someone who has just started can have none the first year
          max={MAX_ANNUAL_DAYS}
          onChange={(value) => onChange({ ...draft, annual: annual.map((r, i) => (together || i === index ? { ...r, days: value } : r)) })}
        />
      </Row>
    )
  }

  return (
    <Section title={title} help={help}>
      <div ref={rows} tabIndex={-1} role="group" aria-label="Semesterdagar">
        {together
          ? field(last, "Semesterdagar per år", "Semesterdagar per år")
          : annual.map(({ fromYear }, i) => {
              const year = yearTitle(fromYear, "accrual", { month: draft.accrualMonth, day: draft.accrualDay })
              const name = i === last ? `${year} och framåt` : year
              // The heading says what is counted in settings, but not in setup.
              return field(i, oneNumber && i === 0 ? `Semesterdagar ${year}` : name, `Semesterdagar ${name}`)
            })}
      </div>
      {/* The two choices are below the text on a phone, and beside it when there is room. */}
      <div className="grid gap-2.5 border-t border-hairline py-3.5 sm:flex sm:min-h-16 sm:items-center sm:justify-between sm:gap-4 sm:py-2.5">
        <div>
          <p className="font-medium">Semesteråret börjar</p>
          <Help>Då får du nya dagar.</Help>
        </div>
        <div className="grid shrink-0 grid-cols-[1fr_2fr] gap-1.5 sm:flex">
          <Select label="Dag" className={START_SELECT} value={draft.accrualDay} options={days} onChange={(day) => onChange(changeStart(draft, { day }, todayKey, current))} />
          <Select label="Månad" className={START_SELECT} value={draft.accrualMonth} options={MONTHS} onChange={(month) => onChange(changeStart(draft, { month }, todayKey, current))} />
        </div>
      </div>
    </Section>
  )
}
