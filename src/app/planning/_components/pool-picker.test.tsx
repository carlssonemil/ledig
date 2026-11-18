import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { PoolPicker } from "./pool-picker"

describe("PoolPicker", () => {
  const html = renderToString(<PoolPicker value="stored" onChange={() => {}} remaining={{ normal: 20, stored: 2, extra: 1 }} />)

  it("uses the shared swatch for every pool instead of a round dot", () => {
    expect(html.match(/data-pool-swatch=/g)).toHaveLength(3)
    expect(html).not.toContain("rounded-full")
  })
  it("tints a pressed tile with its own pool colour", () => {
    for (const pool of ["normal", "stored", "extra"]) {
      expect(html).toContain(`data-[pressed]:bg-[var(--cell-${pool}-soft)]`)
    }
    expect(html).not.toContain("accent-soft")
  })
})
