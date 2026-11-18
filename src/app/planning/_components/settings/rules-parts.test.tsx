import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { HALF_DAY_RULE_OPTIONS } from "@/lib/planner-constants"
import { HalfDayRuleCards } from "./half-day-rule-cards"
import { RulesSection } from "./rules-section"
import { WeekdayChips } from "./weekday-chips"

const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replaceAll("<!-- -->", "")
const noop = () => {}
const description = (value: string) => HALF_DAY_RULE_OPTIONS.find((o) => o.value === value)!.description

describe("HalfDayRuleCards", () => {
  it("expands only the chosen rule, with its full text and a worked example", () => {
    const html = renderToString(<HalfDayRuleCards value="before_all" onChange={noop} aria-label="Regel för halvdagar" />)
    expect(html.match(/role="radio"/g)).toHaveLength(3)
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1)
    expect(html).toContain(description("before_all"))
    expect(html).toContain("Onsdag blir halvdag")
    expect(html).not.toContain(description("before_select"))
    expect(html).toContain("Julafton, nyårsafton och midsommarafton m.fl.")
    expect(html).toContain("Du markerar halvdagar själv.")
  })
  it("shows the midsommar example for the selected-eves rule", () => {
    const html = renderToString(<HalfDayRuleCards value="before_select" onChange={noop} aria-label="Regel för halvdagar" />)
    expect(html).toContain(description("before_select"))
    expect(html).toContain("Midsommarafton är en halvdag.")
    expect(html).not.toContain("Onsdag blir halvdag")
  })
  it("tells where to switch half days on when there is no automatic rule", () => {
    const html = renderToString(<HalfDayRuleCards value="manual" onChange={noop} aria-label="Regel för halvdagar" />)
    expect(html).toContain("Öppna en dag i planeringen")
    expect(html).toContain(description("manual"))
  })
  it("puts the example sentence under the day cells so the card can stay narrow", () => {
    const html = renderToString(<HalfDayRuleCards value="before_all" onChange={noop} aria-label="x" />)
    expect(html).toMatch(/class="[^"]*flex-col[^"]*"[^>]*data-slot="rule-example"/)
    expect(html.indexOf("Tor 14")).toBeLessThan(html.indexOf("Onsdag blir halvdag"))
    expect(html).not.toMatch(/flex-1 text-xs[^>]*>Onsdag/)
  })
  it("names each radio by its title and describes it with the explanation, not the whole card", () => {
    const html = renderToString(<HalfDayRuleCards value="before_all" onChange={noop} aria-label="x" />)
    expect(html.match(/aria-labelledby="/g)).toHaveLength(3)
    expect(html.match(/aria-describedby="/g)).toHaveLength(3)
  })
  it("uses the grid's cell variables and no brown fill on the chosen card", () => {
    const html = renderToString(<HalfDayRuleCards value="before_all" onChange={noop} aria-label="x" />)
    expect(html).toContain("var(--cell-empty)")
    expect(html).toContain("var(--cell-holiday-a)")
    expect(html).not.toContain("bg-accent-soft")
  })
})

describe("WeekdayChips", () => {
  it("renders seven named toggles, Monday first, with the working days pressed", () => {
    const html = renderToString(<WeekdayChips value={[1, 2, 3, 4, 5]} onToggle={noop} aria-label="Arbetsdagar" />)
    expect(html.match(/aria-pressed/g)).toHaveLength(7)
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(5)
    expect(html.indexOf('aria-label="Måndag"')).toBeLessThan(html.indexOf('aria-label="Söndag"'))
    expect(html).toContain('aria-label="Lördag"')
  })
  it("lays the seven chips out as a grid so they fit a 360px screen", () => {
    const html = renderToString(<WeekdayChips value={[1]} onToggle={noop} aria-label="Arbetsdagar" />)
    expect(html).toContain("grid-cols-7")
    expect(html).not.toContain("size-[38px]")
  })
})

describe("RulesSection", () => {
  const props = {
    halfDayRule: "before_all" as const,
    onHalfDayRuleChange: noop,
    evesAreFullDaysOff: false,
    onEvesAreFullDaysOffChange: noop,
    workingDays: [1, 2, 3, 4, 5],
    onToggleWorkingDay: noop,
    onHalfDaysEnabledChange: noop,
  }
  it("hides the rule cards while half days are off", () => {
    const html = renderToString(<RulesSection {...props} halfDaysEnabled={false} />)
    expect(html).not.toContain("radiogroup")
    expect(html).not.toContain("Aftnar är hela lediga dagar")
    expect(html).toContain("Arbetsdagar")
  })
  it("shows the rule cards and the eves switch while half days are on", () => {
    const html = renderToString(<RulesSection {...props} halfDaysEnabled />)
    expect(html).toContain("radiogroup")
    expect(html).toContain("Aftnar är hela lediga dagar")
  })
})
