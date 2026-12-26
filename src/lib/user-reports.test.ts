import { describe, expect, it } from "vitest"
import { senderCode, toIssue } from "./user-reports"

const report = { userId: "2f1c7c9e-0000-4000-8000-000000000001", text: "Fel dag\nHej @nagon ``` #8", browser: "Firefox" }

describe("toIssue", () => {
  it("never shows the user id", () => {
    const { title, body } = toIssue(report)
    expect(title).toBe("Fel dag")
    expect(body).not.toContain(report.userId)
    expect(body).toContain(senderCode(report.userId))
  })
  it("keeps the text inside a fence it can't close", () => {
    expect(toIssue(report).body.startsWith("````text\n")).toBe(true)
  })
  it("shortens a long first line", () => {
    expect(toIssue({ ...report, text: "a".repeat(200) }).title).toHaveLength(70)
  })
})

describe("senderCode", () => {
  it("is the same for the same person and different for others", () => {
    expect(senderCode("a")).toBe(senderCode("a"))
    expect(senderCode("a")).not.toBe(senderCode("b"))
  })
})
