import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { DeductionNote, PlanPoolTiles } from "./plan-pool-tiles"
import { RangeResult } from "./range-result"

/** React inserts <!-- --> between adjacent text nodes; drop them so text assertions read naturally. */
const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replaceAll("<!-- -->", "")

describe("RangeResult", () => {
  it("shows placeholders instead of numbers while there is no range", () => {
    const html = renderToString(<RangeResult status="empty" newCost={0} alreadyPlanned={0} remainingAfter={null} />)
    expect(html).toContain("Välj ett intervall")
    expect(html).toContain("–")
    expect(html).not.toContain("NaN")
  })
  it("shows what the plan charges and what is left", () => {
    const html = renderToString(<RangeResult status="ok" newCost={13} alreadyPlanned={2} remainingAfter={17} />)
    expect(html).toContain("13")
    expect(html).toContain("dagar dras")
    expect(html).toContain("2 redan planerade")
    expect(html).toContain("17")
    expect(html).toContain("kvar efter")
  })
  it("uses the singular for one day and decimal commas for half days", () => {
    expect(renderToString(<RangeResult status="ok" newCost={1} alreadyPlanned={0} remainingAfter={4} />)).toContain("dag dras")
    expect(renderToString(<RangeResult status="ok" newCost={2.5} alreadyPlanned={0} remainingAfter={4} />)).toContain("2,5")
  })
  it("still reads sensibly when every day is already planned", () => {
    const html = renderToString(<RangeResult status="ok" newCost={0} alreadyPlanned={3} remainingAfter={20} />)
    expect(html).toContain("0")
    expect(html).toContain("3 redan planerade")
  })
  it("marks a shortfall with the warn color", () => {
    const html = renderToString(<RangeResult status="overdraw" newCost={41} alreadyPlanned={0} remainingAfter={-11} />)
    expect(html).toContain("text-warn")
    expect(html).toContain("-11")
  })
  it("explains an unchecked range with the text it is given", () => {
    const html = renderToString(
      <RangeResult status="outside" newCost={10} alreadyPlanned={0} remainingAfter={null} windowText="Saldot gäller 1 jan – 31 dec. Kontrolleras när du sparar." />,
    )
    expect(html).toContain("Kontrolleras när du sparar.")
  })
})

describe("PlanPoolTiles", () => {
  const breakdown = { normal: 25, stored: 5, extra: 0 }
  const common = { available: ["normal", "stored", "extra"] as const, breakdown, onToggle: () => {} }
  it("checks the selected pools and disables a pool with no days left", () => {
    const html = renderToString(<PlanPoolTiles {...common} available={[...common.available]} usable={["stored", "normal"]} selected={["stored", "normal"]} />)
    expect(html.match(/aria-checked="true"/g)).toHaveLength(2)
    expect(html).toMatch(/disabled=""[^>]*>[\s\S]*?Extra/)
    expect(html).toContain("Inga dagar kvar")
  })
  it("keeps the last selected pool selected", () => {
    const html = renderToString(<PlanPoolTiles {...common} available={[...common.available]} usable={["stored", "normal"]} selected={["normal"]} />)
    expect(html).toMatch(/aria-checked="true"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*aria-checked="true"/)
  })
  it("names each tile with the right plural and says why a pool cannot be picked", () => {
    const html = renderToString(
      <PlanPoolTiles available={["normal", "stored", "extra"]} usable={["stored", "normal"]} selected={["normal"]} breakdown={{ normal: 1, stored: 5, extra: 0 }} onToggle={() => {}} />,
    )
    expect(html).toContain('aria-label="Normal, 1 dag kvar. Minst en pool måste vara vald"')
    expect(html).toContain('aria-label="Extra, 0 dagar kvar. Inga dagar kvar"')
  })
  it("says when a pool does not exist for the user", () => {
    const html = renderToString(<PlanPoolTiles {...common} available={["normal"]} usable={["normal"]} selected={["normal"]} />)
    expect(html).toContain("Finns inte")
  })
})

describe("PlanPoolTiles pool colours", () => {
  const base = { available: ["normal", "stored", "extra"] as ("normal" | "stored" | "extra")[], usable: ["stored", "normal"] as ("normal" | "stored" | "extra")[], onToggle: () => {} }
  const render = (over: Partial<Parameters<typeof PlanPoolTiles>[0]> = {}) =>
    renderToString(
      <PlanPoolTiles {...base} selected={["stored"]} breakdown={{ normal: 25, stored: 5, extra: 0 }} expiries={[{ pool: "stored", date: "2030-03-31" }]} normalNote="Semesterår 2026/27" {...over} />,
    )

  it("tints a selected tile with its own pool colour and leaves the others plain", () => {
    const html = render()
    expect(html).toContain("bg-[var(--cell-stored-soft)]")
    expect(html).toContain("border-[var(--cell-stored)]")
    expect(html).not.toContain("--cell-normal-soft")
    expect(html).not.toContain("--cell-extra-soft")
  })
  it("uses the shared swatch instead of a round dot", () => {
    const html = render()
    expect(html.match(/data-pool-swatch=/g)).toHaveLength(3)
    expect(html).not.toContain("rounded-full")
  })
  it("shows when stored days expire, but only while the pool has days left", () => {
    expect(render()).toContain("utgår 31 mar 2030")
    expect(render({ breakdown: { normal: 25, stored: 0, extra: 0 } })).not.toContain("utgår")
  })
  it("announces the expiry and the accrual year to screen readers too", () => {
    const html = render({ selected: ["stored", "normal"] })
    expect(html).toContain('aria-label="Sparade, 5 dagar kvar. Utgår 31 mar 2030"')
    expect(html).toContain('aria-label="Normal, 25 dagar kvar. Semesterår 2026/27"')
  })
  it("names the accrual year on the Normal tile, falling back to 'dagar kvar'", () => {
    expect(render()).toContain("Semesterår 2026/27")
    expect(render({ normalNote: undefined })).toContain("dagar kvar")
  })
})

describe("DeductionNote", () => {
  it("shows the order as tags with the full sentence for screen readers", () => {
    const html = renderToString(<DeductionNote selected={["normal", "stored"]} />)
    expect(html.indexOf("Sparade")).toBeLessThan(html.indexOf("Normal"))
    expect(html).toContain("→")
    expect(html).toContain("Dras i ordning: Sparade, sedan Normal.")
    expect(html).toContain("sr-only")
  })
  it("stays a plain sentence for a single pool", () => {
    const html = renderToString(<DeductionNote selected={["normal"]} />)
    expect(html).toContain("Dras från Normal.")
    expect(html).not.toContain("→")
  })
})
