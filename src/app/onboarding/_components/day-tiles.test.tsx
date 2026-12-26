import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { DayTiles } from "./day-tiles"

const html = (normal: number, stored = 0, extra = 0) => renderToStaticMarkup(<DayTiles counts={{ normal, stored, extra }} />)
const kinds = (s: string) => [...s.matchAll(/tile kind-(\w+)/g)].map((m) => m[1])

describe("DayTiles", () => {
  it("one tile per day, in the colour of its kind", () => {
    expect(kinds(html(2, 1, 1))).toEqual(["normal", "normal", "stored", "extra"])
  })
  it("nothing grows until the number is changed", () => {
    expect(html(25)).not.toContain("tiles--live")
  })
  it("stops at 60 and says how many more there are", () => {
    expect(kinds(html(70))).toHaveLength(60)
    expect(html(70)).toContain("och 10 till")
    expect(html(60)).not.toContain("till")
  })
})
