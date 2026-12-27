import { describe, expect, it } from "vitest"
import { en } from "./copy/en"
import { sv } from "./copy/sv"
import { workSentence } from "./setup-copy"

describe("setup headings", () => {
  it("follow the answers", () => {
    expect(sv.setup.yearSentence(25, 25)).toBe("Du får 25 dagar om året.")
    expect(sv.setup.yearSentence(12, 25)).toBe("Du får 12 dagar i år och sedan 25 om året.")
    expect(workSentence(sv, [1, 2, 3, 4, 5])).toBe("Du jobbar måndag till fredag.")
    expect(workSentence(sv, [5, 1, 3])).toBe("Du jobbar måndag, onsdag och fredag.")
    expect(workSentence(sv, [2, 1])).toBe("Du jobbar måndag och tisdag.")
    expect(workSentence(sv, [0, 6, 5])).toBe("Du jobbar fredag till söndag.")
    expect(workSentence(sv, [])).toBe("Vilka dagar jobbar du?")
    expect(sv.setup.totalSentence(39)).toBe("Du har 39 dagar att ta ut.")
  })
  it("in English", () => {
    expect(workSentence(en, [1, 2, 3, 4, 5])).toBe("You work Monday to Friday.")
    expect(workSentence(en, [5, 1, 3])).toBe("You work Monday, Wednesday and Friday.")
    expect(en.setup.yearSentence(12, 25)).toBe("You get 12 days this year and then 25 a year.")
  })
})
