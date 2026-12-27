import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import { toCsv, toJson, type ExportedData } from "./export-data"

const data: ExportedData = {
  account: { name: "Elin", email: "elin@example.com" },
  settings: null,
  pools: [
    { id: "n", poolType: "normal", label: null, total: 25, accrualDate: "2027-01-01", expiryDate: null },
    { id: "s", poolType: "stored", label: "Från 2025", total: 5, accrualDate: "2026-01-01", expiryDate: "2030-12-31" },
  ],
  planned: [
    { id: "1", date: "2027-07-12", label: 'Resa; "Öland"', poolId: "n", poolType: "normal" },
    { id: "2", date: "2027-07-13", label: null, poolId: "s", poolType: "stored" },
  ],
  marks: new Map([["2027-03-01", "half"]]),
}

describe("toCsv", () => {
  it("has a row for each day and quotes what would break the columns", () => {
    expect(toCsv(sv, data)).toBe(
      "\ufeffDatum;Typ;Ledighet;Sparade eller extra dagar\r\n" + '2027-07-12;Vanlig;"Resa; ""Öland""";\r\n' + "2027-07-13;Sparad;;Från 2025\r\n",
    )
  })
})

describe("toJson", () => {
  it("holds everything, also the marked days", () => {
    const copy = JSON.parse(toJson(data, "2027-01-01T00:00:00.000Z"))
    expect(copy).toMatchObject({ account: data.account, pools: data.pools, planned: data.planned, marks: [{ date: "2027-03-01", kind: "half" }] })
  })
})
