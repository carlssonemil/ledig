import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import { bannerText, yearPhase } from "./year-end"

const Y2026 = { start: "2026-01-01", end: "2026-12-31" }

describe("yearPhase", () => {
  it.each([
    ["2025-12-31", "open"],
    ["2026-10-31", "open"],
    ["2026-11-01", "ending"],
    ["2026-12-31", "ending"],
    ["2027-01-01", "past"],
  ])("%s is %s", (today, phase) => expect(yearPhase(Y2026, today)).toBe(phase))
})

describe("bannerText", () => {
  const text = (o: Partial<Parameters<typeof bannerText>[1]> = {}) =>
    bannerText(sv, { balance: { normal: 7, stored: 5, extra: 0 }, window: Y2026, year: "2026", todayKey: "2026-12-26", next: { kind: "none" }, used: 18, expiring: 0, saving: 0, saved: 0, ...o })

  it("the next vacation gives way to days that are about to be lost", () => {
    expect(text({ todayKey: "2026-06-01" })).toEqual({ title: "Du har 12 dagar kvar.", detail: "Ingen ledighet är planerad.", canSave: false })
    expect(text()).toEqual({ title: "Du har 12 dagar kvar.", detail: "7 av dem gäller till 31 december.", canSave: true })
  })
  it("counts saved and extra days that expire before the year ends", () => {
    expect(text({ expiring: 5 }).detail).toBe("De gäller till 31 december.")
    expect(text({ expiring: 2 }).detail).toBe("9 av dem gäller till 31 december.")
    expect(text({ balance: { normal: 0, stored: 5, extra: 0 }, expiring: 3 }).detail).toBe("3 av dem gäller till 31 december.")
  })
  it("saved days alone aren't in a hurry", () => {
    expect(text({ balance: { normal: 0, stored: 5, extra: 0 } }).detail).toBe("Ingen ledighet är planerad.")
    expect(text({ balance: { normal: -1, stored: 5, extra: 0 } }).detail).toBe("Ingen ledighet är planerad.")
  })
  it("says nothing about the next vacation for another year than the current one", () => {
    expect(text({ todayKey: "2025-06-01", next: null })).toEqual({ title: "Du har 12 dagar kvar.", detail: null, canSave: false })
  })
  it("a vacation year over two calendar years is called what it is", () => {
    const past = { todayKey: "2027-01-05", next: null, year: "2025/26" }
    expect(text(past).title).toBe("7 vanliga dagar blev över semesteråret 2025/26.")
    expect(text({ ...past, used: 0 }).title).toBe("Ingen semester är inlagd semesteråret 2025/26.")
  })
  it("a past year only tells what was left of its own days", () => {
    expect(text({ todayKey: "2027-01-05", next: null })).toEqual({ title: "7 vanliga dagar blev över 2026.", detail: null, canSave: true })
    expect(text({ todayKey: "2027-01-05", used: 0 })).toEqual({ title: "Ingen semester är inlagd 2026.", detail: null, canSave: false })
  })

  it("days that are saved automatically aren't at risk", () => {
    expect(text({ saving: 5, saved: 5 })).toEqual({ title: "Du har 12 dagar kvar.", detail: "2 av dem gäller till 31 december.", canSave: true })
    expect(text({ saving: 7, saved: 7 })).toEqual({ title: "Du har 12 dagar kvar.", detail: "Ingen ledighet är planerad.", canSave: false })
    expect(text({ balance: { normal: 0, stored: 5, extra: 0 }, expiring: 3 }).canSave).toBe(false)
  })
  it("and aren't left over afterwards", () => {
    const past = (o: Parameters<typeof text>[0]) => text({ todayKey: "2027-01-05", next: null, ...o })
    expect(past({ saving: 5, saved: 5 })).toMatchObject({ title: "2 vanliga dagar blev över 2026.", canSave: true })
    expect(past({ saving: 7, saved: 7 })).toMatchObject({ title: "7 dagar från 2026 är sparade.", canSave: false })
    expect(past({ balance: { normal: 0, stored: 0, extra: 0 }, saved: 1 }).title).toBe("1 dag från 2026 är sparad.")
    expect(past({ balance: { normal: 0, stored: 0, extra: 0 } }).title).toBe("Du använde alla dina vanliga dagar 2026.")
  })
})
