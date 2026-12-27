import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { Legend } from "@/components/legend"
import { VacationList } from "@/components/vacation-list"
import type { Period } from "@/lib/planning-view"
import { Button } from "./button"
import { InlineError } from "./inline-error"
import { KindTile } from "./kind-tile"
import { NumberField } from "./number-field"
import { comingUp } from "./scroll-area"
import { Segmented } from "./segmented"

const nothing = () => {}
/** The opening tag of every button, with its text. */
const buttons = (el: ReactElement) =>
  [...renderToStaticMarkup(el).matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, tag, body]) => ({
    tag,
    text: body.replace(/<[^>]+>/g, ""),
    off: / disabled=/.test(tag),
    on: tag.includes('aria-pressed="true"'),
  }))
const textOf = (el: ReactElement) => renderToStaticMarkup(el).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()

describe("Button", () => {
  it("keeps its name while it waits, and can't be pressed again", () => {
    const [button] = buttons(<Button pending>Spara</Button>)
    expect(button).toMatchObject({ text: "Spara", off: true })
    expect(button.tag).toContain('aria-busy="true"')
  })
  it("says nothing about waiting otherwise", () => {
    const [button] = buttons(<Button>Spara</Button>)
    expect(button.off).toBe(false)
    expect(button.tag).not.toContain(' aria-busy=')
  })
})

describe("NumberField", () => {
  it("names its buttons and shows halves with a comma", () => {
    const html = renderToStaticMarkup(<NumberField label="Dagar" value={4.5} min={1} max={10} onChange={nothing} />)
    expect(html).toContain('aria-label="Dagar, färre"')
    expect(html).toContain('aria-label="Dagar, fler"')
    expect(html).toContain(">4,5<")
  })
  it("stops at its limits", () => {
    const states = (value: number) => buttons(<NumberField label="Dagar" value={value} min={20} max={22} onChange={nothing} />).map((b) => b.off)
    expect(states(20)).toEqual([true, false])
    expect(states(21)).toEqual([false, false])
    expect(states(22)).toEqual([false, true])
  })
  it("steps from a half to a whole number", () => {
    const onChange = vi.fn()
    const drawn = vi.fn()
    const Probe = () => {
      drawn(NumberField({ label: "Dagar", value: 4.5, min: 1, max: 10, onChange }))
      return null
    }
    renderToStaticMarkup(<Probe />)
    const field = drawn.mock.calls[0][0] as ReactElement<{ children: ReactElement<{ onClick: () => void }>[] }>
    field.props.children[0].props.onClick()
    field.props.children[2].props.onClick()
    expect(onChange.mock.calls).toEqual([[4], [5]])
  })
})

describe("Segmented", () => {
  it("has exactly one choice on", () => {
    const options = [{ value: "a", label: "Ljust" }, { value: "b", label: "Mörkt" }, { value: "c", label: "Auto" }]
    const found = buttons(<Segmented label="Utseende" value="b" options={options} onChange={nothing} />)
    expect(found.map((b) => [b.text, b.on])).toEqual([["Ljust", false], ["Mörkt", true], ["Auto", false]])
  })
})

describe("InlineError", () => {
  it("has the error colour, an icon and is read out", () => {
    const html = renderToStaticMarkup(<InlineError>Det gick inte att spara.</InlineError>)
    expect(html).toContain("text-error")
    expect(html).toContain("<svg")
    expect(html).toContain('role="alert"')
  })
})

describe("KindTile", () => {
  it("shows that it's on with a tick, not only with colour", () => {
    const tile = (checked: boolean) => renderToStaticMarkup(<KindTile pool="stored" detail="3 kvar" checked={checked} faded onClick={nothing} />)
    expect(tile(true)).toMatch(/<svg(?![^>]*opacity-0)/)
    expect(tile(false)).toMatch(/<svg[^>]*opacity-0/)
    expect(tile(true)).toContain('aria-pressed="true"')
    expect(tile(true)).toContain("kind-stored")
  })
  it("can't be pressed when nothing is left", () => {
    expect(buttons(<KindTile pool="extra" detail="inga kvar" checked={false} disabled onClick={nothing} />)[0]).toMatchObject({ off: true, text: "Extrainga kvar" })
  })
})

describe("comingUp", () => {
  it("names the next two headings", () => {
    expect(comingUp(["Arbetsdagar", "Halvdagar", "Aftnar"])).toBe("Arbetsdagar, halvdagar")
    expect(comingUp(["Aftnar"])).toBe("Aftnar")
    expect(comingUp([])).toBe("")
  })
})

describe("Legend", () => {
  it("leaves out saved and extra days when there are none left, but never normal days", () => {
    expect(textOf(<Legend balance={{ normal: 0, stored: 0, extra: 0 }} used={[]} eves={false} halfDays={false} />)).toBe("0 vanliga kvar Röd dag")
  })
  it("joins the days left with the colours", () => {
    expect(textOf(<Legend balance={{ normal: 5, stored: 1, extra: 0 }} used={["stored"]} eves halfDays />)).toBe("5 vanliga kvar 1 sparad kvar Röd dag eller afton Halvdag")
  })
  it("only names a kind that is used up but planned in the year", () => {
    expect(textOf(<Legend balance={{ normal: 0, stored: 0, extra: 0 }} used={["stored"]} eves={false} halfDays={false} />)).toBe("0 vanliga kvar Sparad Röd dag")
  })
})

describe("VacationList", () => {
  const period = { id: "p1", label: "Sommar", start: "2027-07-12", end: "2027-08-06", kinds: [{ pool: "normal", days: 15 }, { pool: "stored", days: 5 }] } as Period
  it("says which kind of days a vacation uses", () => {
    expect(textOf(<VacationList periods={[period]} />)).toBe("Sommar 12 jul–6 aug 15 vanliga, 5 sparade")
    expect(textOf(<VacationList periods={[{ ...period, label: null }]} />)).toMatch(/^Ledigt /)
  })
  it("can be pressed only when there is something to open", () => {
    expect(buttons(<VacationList periods={[period]} />)).toHaveLength(0)
    expect(buttons(<VacationList periods={[period]} onOpen={nothing} />)).toHaveLength(1)
  })
})
