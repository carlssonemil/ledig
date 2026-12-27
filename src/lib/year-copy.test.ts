import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import { nextSentence, splitNote, viewSpan, yearTitle } from "./year-copy"

describe("banner", () => {
  it.each([
    [4, "Du har 4 dagar kvar."],
    [1, "Du har 1 dag kvar."],
    [0, "Du har inga dagar kvar."],
    [4.5, "Du har 4,5 dagar kvar."],
    [-1, "Du har planerat 1 dag för mycket."],
    [-3, "Du har planerat 3 dagar för mycket."],
  ])("%s days left", (left, text) => expect(sv.year.daysLeft(left)).toBe(text))

  it.each([
    [7, 12, "7 av dem gäller till 31 december."],
    [1, 12, "1 av dem gäller till 31 december."],
    [7, 7, "De gäller till 31 december."],
    [1, 1, "Den gäller till 31 december."],
  ])("%s of %s days are about to be lost", (atRisk, left, text) => expect(sv.year.ending(atRisk, left, "2026-12-31")).toBe(text))

  it.each([
    [2, "2 vanliga dagar blev över 2026."],
    [1, "1 vanlig dag blev över 2026."],
    [0, "Du använde alla dina vanliga dagar 2026."],
    [-1, "Du planerade 1 dag för mycket 2026."],
  ])("%s days left when the year ended", (left, text) => expect(sv.year.past(left, "2026")).toBe(text))

  it("tells about the next vacation", () => {
    expect(nextSentence(sv, { kind: "upcoming", name: "Sommar", startKey: "2027-07-05", daysTo: 27 })).toBe("Sommar börjar om 27 dagar.")
    expect(nextSentence(sv, { kind: "upcoming", name: null, startKey: "2027-07-05", daysTo: 1 })).toBe("Ledigt börjar om 1 dag.")
    expect(nextSentence(sv, { kind: "ongoing", name: "Sommar", endKey: "2027-08-06" })).toBe("Sommar pågår till 6 augusti.")
    expect(nextSentence(sv, { kind: "none" })).toBe("Ingen ledighet är planerad.")
  })
})

describe("calendar row", () => {
  const april = { month: 4, day: 1 }
  it("titles", () => {
    expect(yearTitle(2027, "calendar", april)).toBe("2027")
    expect(yearTitle(2027, "accrual", april)).toBe("2027/28")
    expect(yearTitle(2099, "accrual", april)).toBe("2099/00")
  })
  it("says what each way to show a year covers", () => {
    expect(viewSpan(sv, 2027, "calendar", april)).toBe("januari till december 2027")
    expect(viewSpan(sv, 2027, "accrual", april)).toBe("april 2027 till mars 2028")
    expect(viewSpan(sv, 2027, "accrual", { month: 1, day: 15 })).toBe("15 januari 2027 till 14 januari 2028")
  })
  it("explains which vacation year the normal days belong to", () => {
    expect(sv.calendar.normalDays("2027-04-01", "2028-03-31")).toBe("Vanliga dagar gäller semesteråret 1 april 2027 till 31 mars 2028.")
  })
  it("legend", () => {
    expect(sv.calendar.left("normal", 1)).toEqual({ count: "1", words: "vanlig kvar" })
    expect(sv.calendar.left("stored", 2)).toEqual({ count: "2", words: "sparade kvar" })
    expect(sv.calendar.left("extra", 1)).toEqual({ count: "1", words: "extra kvar" })
    expect(sv.calendar.left("stored", 4.5)).toEqual({ count: "4,5", words: "sparade kvar" })
  })
})

describe("list", () => {
  it("counts kinds", () => {
    expect(sv.ofKind("normal", 2)).toBe("2 vanliga")
    expect(sv.ofKind("stored", 1)).toBe("1 sparad")
  })
  it("chooses singular only for exactly one, with a decimal comma", () => {
    expect([1, 0.5, 2, 2.5].map(sv.countDays)).toEqual(["1 dag", "0,5 dagar", "2 dagar", "2,5 dagar"])
  })
  it("expiring days", () => {
    expect(sv.year.expiry("extra", 1, "2027-12-31")).toBe("1 extra dag går ut 31 dec 2027.")
    expect(sv.year.expiry("stored", 2, "2030-12-31")).toBe("2 sparade dagar går ut 31 dec 2030.")
  })
  it("dates", () => {
    expect(sv.dateSpan("2027-06-21", "2027-06-21")).toBe("21 jun")
    expect(sv.dateSpan("2027-06-21", "2027-06-24")).toBe("21–24 jun")
    expect(sv.dateSpan("2027-06-28", "2027-07-02")).toBe("28 jun–2 jul")
    expect(sv.longDate("2027-06-25")).toBe("25 juni")
  })
})

describe("monthSpan", () => {
  it("names the first and last month, or the only one", () => {
    expect(sv.monthSpan([{ year: 2026, month: 3 }, { year: 2026, month: 4 }, { year: 2027, month: 0 }])).toBe("april–januari")
    expect(sv.monthSpan([{ year: 2026, month: 0 }])).toBe("januari")
  })
})

describe("a vacation that is split", () => {
  const parts = [{ start: "2027-07-05", end: "2027-07-13" }, { start: "2027-07-15", end: "2027-07-16" }]
  it("says so before saving", () => {
    expect(splitNote(sv, parts.slice(0, 1))).toBeNull()
    expect(splitNote(sv, parts)).toBe("Blir två ledigheter: 5–13 jul och 15–16 jul.")
    expect(splitNote(sv, [...parts, parts[0], parts[1]])).toBe("Blir 4 ledigheter.")
  })
  it("and after", () => {
    expect(sv.toast.split("Sommar", 2)).toBe("Sommar är delad i två.")
    expect(sv.toast.split(null, 3)).toBe("Ledigheten är delad i tre.")
  })
})

describe("saved days", () => {
  const { saving, saved, savedQuestion } = sv.year
  it("says where they come from and where they go", () => {
    expect(saving(5, "2026", "2027")).toBe("5 dagar från 2026 sparas till 2027.")
    expect(saving(1, "2026/27", "2027/28")).toBe("1 dag från 2026/27 sparas till 2027/28.")
    expect(saving(0, "2026", "2027")).toBe("Inga dagar från 2026 sparas.")
    expect(saved(5, "2026")).toBe("5 dagar från 2026 är sparade.")
    expect(saved(1, "2026")).toBe("1 dag från 2026 är sparad.")
    expect(savedQuestion("2026")).toBe("Har du redan lagt in dagarna från 2026?")
  })
})
