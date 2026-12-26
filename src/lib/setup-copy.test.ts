import { describe, expect, it } from "vitest"
import { totalSentence, workSentence, yearSentence } from "./setup-copy"

describe("setup headings", () => {
  it("follow the answers", () => {
    expect(yearSentence(25, 25)).toBe("Du får 25 dagar om året.")
    expect(yearSentence(12, 25)).toBe("Du får 12 dagar i år och sedan 25 om året.")
    expect(workSentence([1, 2, 3, 4, 5])).toBe("Du jobbar måndag till fredag.")
    expect(workSentence([5, 1, 3])).toBe("Du jobbar måndag, onsdag och fredag.")
    expect(workSentence([2, 1])).toBe("Du jobbar måndag och tisdag.")
    expect(workSentence([0, 6, 5])).toBe("Du jobbar fredag till söndag.")
    expect(workSentence([])).toBe("Vilka dagar jobbar du?")
    expect(totalSentence(39)).toBe("Du har 39 dagar att ta ut.")
  })
})
