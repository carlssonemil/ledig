import { renderToString as rts } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { PoolEntry } from "@/actions/settings"
import { addDays } from "@/lib/date-key"
import { todayStockholm } from "@/lib/stockholm"
import { initialPoolsDraft } from "./pool-draft"
import { NewBatchRow, PoolEditRow } from "./pool-edit-row"
import { PoolsSection } from "./pools-section"

const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replaceAll("<!-- -->", "")
const noop = () => {}

const stored: PoolEntry = { id: "s1", poolType: "stored", label: null, dayCount: 5, accrualDate: "2025-04-01", expiryDate: null }
const extra: PoolEntry = { id: "e1", poolType: "extra", label: "Övertid", dayCount: 2, accrualDate: "2026-01-01", expiryDate: "2099-12-01" }
const row = (pool: PoolEntry, editing: boolean) => (
  <PoolEditRow pool={pool} editing={editing} onEdit={noop} onDone={noop} onCancel={noop} onChange={noop} onDelete={noop} />
)

describe("PoolEditRow", () => {
  it("is a plain bordered row with a pool color dot and named edit/delete buttons", () => {
    const html = renderToString(row(extra, false))
    expect(html).not.toContain('data-slot="form-card"')
    expect(html).toContain('aria-label="Redigera Övertid"')
    expect(html).toContain('aria-label="Ta bort Övertid"')
    expect(html).toContain("var(--cell-extra)")
    expect(renderToString(row(stored, false))).toContain("var(--cell-stored)")
  })
  it("turns into a neutral form card while editing, with Klart and Avbryt and no tinted panel", () => {
    const html = renderToString(row(extra, true))
    expect(html).toContain('data-slot="form-card"')
    expect(html).toContain("Klart")
    expect(html).toContain("Avbryt")
    expect(html).not.toContain("bg-bg-sunk")
    expect(html).not.toContain("accent-soft")
  })
  it("flags an expiry within 30 days in the warn color", () => {
    const soon = { ...extra, expiryDate: addDays(todayStockholm(), 10) }
    expect(renderToString(row(soon, false))).toContain("text-warn")
    expect(renderToString(row(extra, false))).not.toContain("text-warn")
  })
})

describe("pool swatch in settings rows", () => {
  it("uses the shared swatch, aligned with the title line, instead of a round dot", () => {
    for (const pool of [stored, extra]) {
      const html = renderToString(row(pool, false))
      expect(html).toContain(`data-pool-swatch="${pool.poolType}"`)
      expect(html).not.toContain("size-2 ") // the old 8px dot (the badge pill is rounded-full on purpose)
      expect(html).toContain("items-start")
      expect(html).toMatch(/data-pool-swatch="[a-z]+"[^>]*class="[^"]*\bmt-1\b/)
      expect(html).toContain("self-center") // edit/delete stay centred on the row
    }
  })
  it("does the same for an unsaved batch", () => {
    const html = renderToString(<NewBatchRow label="Bonus" dayCount={3} expiryDate={null} onDelete={noop} />)
    expect(html).toContain('data-pool-swatch="extra"')
    expect(html).not.toContain("size-2 ")
  })
})

describe("NewBatchRow", () => {
  it("marks an unsaved batch as new and lets it be removed", () => {
    const html = renderToString(<NewBatchRow label="Bonus" dayCount={3} expiryDate={null} onDelete={noop} />)
    expect(html).toContain("ny")
    expect(html).toContain('aria-label="Ta bort Bonus"')
  })
})

describe("PoolsSection", () => {
  it("lists saved and extra pools and offers a dashed add button", () => {
    const html = renderToString(<PoolsSection original={[stored, extra]} draft={initialPoolsDraft([stored, extra])} onDraftChange={noop} />)
    expect(html).toContain("Sparade")
    expect(html).toContain("Extra")
    expect(html).toContain("Övertid")
    expect(html).toContain("Lägg till extra dagar")
    expect(html).toContain("border-dashed")
    expect(html).not.toContain('data-slot="form-card"')
  })
  it("says so when there are no saved days", () => {
    const html = renderToString(<PoolsSection original={[extra]} draft={initialPoolsDraft([extra])} onDraftChange={noop} />)
    expect(html).toContain("Inga sparade dagar")
  })
})
