import { describe, expect, it } from "vitest"
import { monthStepFromKey, type KeyEventLike } from "@/lib/keyboard"

const ev = (o: Partial<KeyEventLike> = {}): KeyEventLike => ({
  key: "ArrowRight",
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  defaultPrevented: false,
  target: { tagName: "BODY", isContentEditable: false, closest: () => null },
  ...o,
})

describe("monthStepFromKey", () => {
  it("maps plain arrows to a month step", () => {
    expect(monthStepFromKey(ev({ key: "ArrowRight" }))).toBe(1)
    expect(monthStepFromKey(ev({ key: "ArrowLeft" }))).toBe(-1)
  })
  it("ignores other keys and modified arrows", () => {
    expect(monthStepFromKey(ev({ key: "a" }))).toBe(0)
    expect(monthStepFromKey(ev({ metaKey: true }))).toBe(0)
    expect(monthStepFromKey(ev({ shiftKey: true }))).toBe(0)
  })
  it("ignores events another widget already handled", () => {
    expect(monthStepFromKey(ev({ defaultPrevented: true }))).toBe(0)
  })
  it("ignores text fields", () => {
    expect(monthStepFromKey(ev({ target: { tagName: "INPUT", closest: () => null } }))).toBe(0)
    expect(monthStepFromKey(ev({ target: { tagName: "DIV", isContentEditable: true, closest: () => null } }))).toBe(0)
  })
  it("ignores arrows inside dialogs, groups and the day editor", () => {
    const inside = { tagName: "BUTTON", closest: () => ({}) }
    expect(monthStepFromKey(ev({ target: inside }))).toBe(0)
  })
})
