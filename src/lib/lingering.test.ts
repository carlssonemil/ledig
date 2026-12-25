import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { lingering } from "./lingering"

describe("lingering", () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const setup = () => {
    const seen: (string | null)[] = []
    return { seen, pointed: lingering<string>((v) => seen.push(v), 250) }
  }

  it("shows a new value at once", () => {
    const { seen, pointed } = setup()
    pointed.set("sommar")
    pointed.set("påsk")
    expect(seen).toEqual(["sommar", "påsk"])
  })
  it("never lets go while moving between days of the same vacation", () => {
    const { seen, pointed } = setup()
    pointed.set("sommar")
    pointed.set(null)
    vi.advanceTimersByTime(200)
    pointed.set("sommar")
    vi.advanceTimersByTime(1000)
    expect(seen).toEqual(["sommar", "sommar"])
  })
  it("lets go after the wait, also when the pointer moves on over ordinary days", () => {
    const { seen, pointed } = setup()
    pointed.set("sommar")
    for (let i = 0; i < 5; i++) {
      pointed.set(null)
      vi.advanceTimersByTime(60)
    }
    expect(seen).toEqual(["sommar", null])
  })
  it("can let go at once, and then stays quiet", () => {
    const { seen, pointed } = setup()
    pointed.set("sommar")
    pointed.set(null)
    pointed.clear()
    vi.advanceTimersByTime(1000)
    expect(seen).toEqual(["sommar", null])
  })
})
