import { describe, expect, it } from "vitest"
import { countLabel, deductionNote, overdrawText, planButtonLabel } from "./plan-summary"

describe("planButtonLabel", () => {
  it("names the number of days it will charge, with the right plural and decimal comma", () => {
    expect(planButtonLabel(13, true)).toBe("Planera 13 dagar")
    expect(planButtonLabel(1, true)).toBe("Planera 1 dag")
    expect(planButtonLabel(0.5, true)).toBe("Planera 0,5 dagar")
    expect(planButtonLabel(13.5, true)).toBe("Planera 13,5 dagar")
  })
  it("has no count when there is no range or nothing new to charge", () => {
    expect(planButtonLabel(0, true)).toBe("Planera")
    expect(planButtonLabel(5, false)).toBe("Planera")
  })
})

describe("countLabel", () => {
  it("pairs the number with the right word", () => {
    expect(countLabel(1)).toBe("1 dag")
    expect(countLabel(2.5)).toBe("2,5 dagar")
  })
})

describe("deductionNote", () => {
  it("lists the pools in deduction order regardless of selection order", () => {
    expect(deductionNote(["normal", "stored"])).toBe("Dras i ordning: Sparade, sedan Normal.")
    expect(deductionNote(["extra", "normal", "stored"])).toBe("Dras i ordning: Sparade, sedan Normal, sedan Extra.")
  })
  it("says where a single pool is drawn from", () => {
    expect(deductionNote(["normal"])).toBe("Dras från Normal.")
  })
})

describe("overdrawText", () => {
  it("explains the shortfall and names the selected pools", () => {
    expect(overdrawText(41, 30, ["normal", "stored"], true)).toBe(
      "Du behöver 41 men det finns bara 30 kvar i Sparade och Normal. Välj kortare period eller lägg till Extra.",
    )
  })
  it("leaves out the Extra hint when it does not apply", () => {
    expect(overdrawText(41, 30, ["normal", "stored"], false)).toBe("Du behöver 41 men det finns bara 30 kvar i Sparade och Normal.")
    expect(overdrawText(3, 2.5, ["normal"], false)).toBe("Du behöver 3 men det finns bara 2,5 kvar i Normal.")
  })
  it("joins three pools with commas and a final och", () => {
    expect(overdrawText(9, 1, ["extra", "stored", "normal"], false)).toContain("i Sparade, Normal och Extra.")
  })
})
