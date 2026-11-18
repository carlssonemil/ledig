import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SettingsPanel, SettingsPanels } from "./settings-panel"

describe("SettingsPanels", () => {
  it("stacks its panels in one grid cell, so the modal is as tall as the tallest tab", () => {
    const html = renderToString(<SettingsPanels>x</SettingsPanels>)
    expect(html).toContain("grid")
    expect(html).toContain("min-h-0")
  })
  it("scrolls only vertically: switches pad their click target outside the row, which would otherwise add a horizontal scrollbar", () => {
    const html = renderToString(<SettingsPanels>x</SettingsPanels>)
    expect(html).toContain("overflow-x-hidden")
    expect(html).toContain("overflow-y-auto")
    expect(html).toContain("pr-3")
  })
})

describe("SettingsPanel", () => {
  it("puts every panel in the same grid cell", () => {
    for (const active of ["rules", "year"] as const) {
      const html = renderToString(<SettingsPanel id="rules" active={active} problem={null}>x</SettingsPanel>)
      expect(html).toContain("col-start-1")
      expect(html).toContain("row-start-1")
    }
  })
  it("hides an inactive panel with visibility, not display, so it keeps its height but leaves the tab order and the accessibility tree", () => {
    const hidden = renderToString(<SettingsPanel id="pools" active="rules" problem={null}>x</SettingsPanel>)
    expect(hidden).toContain("invisible")
    expect(hidden).not.toMatch(/\shidden=""/)
    expect(hidden).toContain('id="settings-panel-pools"')
    expect(hidden).toContain('aria-labelledby="settings-tab-pools"')
    expect(renderToString(<SettingsPanel id="rules" active="rules" problem={null}>x</SettingsPanel>)).not.toContain("invisible")
  })
  it("shows a problem only in the panel that owns it", () => {
    const problem = { tab: "rules" as const, message: "Välj minst en arbetsdag." }
    expect(renderToString(<SettingsPanel id="rules" active="rules" problem={problem}>x</SettingsPanel>)).toContain("Välj minst en arbetsdag.")
    expect(renderToString(<SettingsPanel id="year" active="rules" problem={problem}>x</SettingsPanel>)).not.toContain("Välj minst en arbetsdag.")
  })
})
