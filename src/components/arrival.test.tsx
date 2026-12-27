import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { Period } from "@/lib/planning-view"
import { ProblemPage } from "./problem-page"
import { VacationList } from "./vacation-list"

describe("VacationList", () => {
  const period = (id: string, dates: string[]) =>
    ({ id, label: id, start: dates[0], end: dates.at(-1), dates, kinds: [{ pool: "normal", days: dates.length }] }) as Period
  const periods = [period("Jul", ["2026-12-30", "2027-01-04"]), period("Sommar", ["2027-07-12", "2027-07-13"])]

  it("a vacation arrives with its first day in the year on screen", () => {
    const arriving = new Map([["2027-01-04", 120], ["2027-07-12", 165], ["2027-07-13", 210]])
    const html = renderToStaticMarkup(<VacationList periods={periods} arriving={arriving} />)
    expect(html.match(/--delay:\d+ms/g)).toEqual(["--delay:120ms", "--delay:165ms"])
  })
  it("nothing moves later on", () => {
    expect(renderToStaticMarkup(<VacationList periods={periods} arriving={null} />)).not.toMatch(/settle|--delay/)
  })
})

describe("ProblemPage", () => {
  const page = (word: "404" | "OJ!" | "OH!") =>
    renderToStaticMarkup(<ProblemPage word={word} title="Sidan finns inte." text="Adressen är fel."><b>Hem</b></ProblemPage>)

  it.each([["404", 7 * 16, 13 + 18 + 13], ["OJ!", 7 * 13, 14 + 10 + 6], ["OH!", 7 * 13, 14 + 16 + 6]] as const)("writes %s with planned days", (word, all, planned) => {
    expect(page(word).match(/class="day /g)).toHaveLength(all)
    expect(page(word).match(/day--normal day--new/g)).toHaveLength(planned)
  })
  it("the picture isn't read out, the message is", () => {
    expect(page("404")).toMatch(/aria-hidden="true" class="months--first/)
    expect(page("404")).toContain("Sidan finns inte.</h1>")
  })
})
