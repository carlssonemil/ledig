import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { dayOfWeek, eachDay } from "@/lib/date-key"
import type { DayMap } from "@/lib/day-map"
import type { SuggestionGroup } from "@/lib/suggestions"
import { SuggestionList } from "./suggestion-list"

const dayMap = Object.fromEntries(
  eachDay("2027-04-01", "2027-05-31").map((date) => {
    const base = ["2027-05-01", "2027-05-06"].includes(date) ? "holiday" : [0, 6].includes(dayOfWeek(date)) ? "weekend" : "default"
    return [date, { state: base, baseState: base, ruleState: base }]
  }),
) as DayMap
const week: SuggestionGroup = {
  label: "En vecka",
  suggestions: [{
    name: "Kristi himmelsfärd", from: "2027-05-03", to: "2027-05-07", start: "2027-05-01", end: "2027-05-09", cost: 4, daysOff: 9,
    picks: { "2027-05-03": "stored", "2027-05-04": "normal", "2027-05-05": "normal", "2027-05-07": "normal" },
  }],
}
const weekend: SuggestionGroup = {
  label: "Långhelg",
  suggestions: [{ name: "Kristi himmelsfärd", from: "2027-05-07", to: "2027-05-07", start: "2027-05-06", end: "2027-05-09", cost: 1, daysOff: 4, picks: { "2027-05-07": "normal" } }],
}
const nothing = () => {}
const html = (groups: SuggestionGroup[], length = "En vecka") =>
  renderToStaticMarkup(<SuggestionList groups={groups} length={length} dayMap={dayMap} onLength={nothing} onPick={nothing} />)

describe("SuggestionList", () => {
  it("a card says what it is and what you get", () => {
    expect(html([week])).toContain('aria-label="Kristi himmelsfärd, 3–7 maj, 9 dagar ledigt, 4 semesterdagar"')
    expect(html([weekend])).toContain('aria-label="Kristi himmelsfärd, 7 maj, 4 dagar ledigt, 1 semesterdag"')
  })
  it("draws only the days off, in the colours that will be used, under the right weekday", () => {
    const out = html([week])
    expect(out.match(/class="day /g)).toHaveLength(9)
    expect(out.match(/day--stored/g)).toHaveLength(1)
    expect(out.match(/day--normal/g)).toHaveLength(3)
    expect(out.match(/day--off/g)).toHaveLength(2)
    expect(out).toMatch(/style="grid-column-start:6"[^>]*>1</)
  })
  it("there is a choice of length only when there is more than one, and it opens on one that exists", () => {
    expect(html([week])).not.toContain("Hur länge")
    expect(html([weekend, week])).toContain("Hur länge")
    expect(html([weekend])).toContain("4 dagar ledigt")
  })
})
