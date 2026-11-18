import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SettingsNav } from "./settings-nav"

const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replaceAll("<!-- -->", "")
const noop = () => {}

describe("SettingsNav", () => {
  it("renders the three sections as tabs with one selected", () => {
    const html = renderToString(<SettingsNav tab="rules" onTabChange={noop} errorTabs={new Set()} poolCount={0} />)
    expect(html.match(/role="tab"/g)).toHaveLength(3)
    for (const label of ["Semesterår", "Regler", "Sparade &amp; extra"]) expect(html).toContain(label)
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    expect(html.match(/tabindex="-1"/g)).toHaveLength(2)
    expect(html).toContain('aria-controls="settings-panel-rules"')
    expect(html).toContain('id="settings-tab-rules"')
  })
  it("marks only the tabs that own an error", () => {
    const html = renderToString(<SettingsNav tab="year" onTabChange={noop} errorTabs={new Set(["rules"] as const)} poolCount={0} />)
    expect(html.match(/aria-label="Fel"/g)).toHaveLength(1)
  })
  it("shows how many saved and extra pools there are", () => {
    expect(renderToString(<SettingsNav tab="year" onTabChange={noop} errorTabs={new Set()} poolCount={3} />)).toContain(">3<")
    expect(renderToString(<SettingsNav tab="year" onTabChange={noop} errorTabs={new Set()} poolCount={0} />)).not.toContain(">0<")
  })
})
