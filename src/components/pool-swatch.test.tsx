import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { POOL_CHECK, POOL_PRESSED, POOL_SELECTED, PoolSwatch } from "./pool-swatch"

const POOLS = ["normal", "stored", "extra"] as const

describe("PoolSwatch", () => {
  it("is a decorative rounded square in the pool's cell colour", () => {
    const html = renderToString(<PoolSwatch pool="stored" />)
    expect(html).toContain('data-pool-swatch="stored"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain("var(--cell-stored)")
    expect(html).not.toContain("rounded-full")
  })
})

describe.each([
  ["POOL_SELECTED", POOL_SELECTED],
  ["POOL_PRESSED", POOL_PRESSED],
  ["POOL_CHECK", POOL_CHECK],
])("%s", (_name, map) => {
  it.each(POOLS)("%s only references its own pool's tokens", (pool) => {
    const others = POOLS.filter((p) => p !== pool)
    expect(map[pool]).toContain(`--cell-${pool}`)
    for (const o of others) expect(map[pool]).not.toContain(`--cell-${o}`)
  })
})

describe("tint classes", () => {
  it("selected and pressed use the soft tint and the solid border", () => {
    expect(POOL_SELECTED.extra).toContain("bg-[var(--cell-extra-soft)]")
    expect(POOL_SELECTED.extra).toContain("border-[var(--cell-extra)]")
    expect(POOL_PRESSED.extra).toContain("data-[pressed]:bg-[var(--cell-extra-soft)]")
    expect(POOL_PRESSED.extra).toContain("data-[pressed]:border-[var(--cell-extra)]")
  })
})
