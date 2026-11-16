export type KeyEventLike = {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  defaultPrevented: boolean
  target: unknown // a DOM EventTarget in the browser, a plain stub in tests
}

type TargetShape = { tagName?: string; isContentEditable?: boolean; closest?: (selector: string) => unknown }

/** Widgets that own the arrow keys themselves (or sit in a modal layer): never steal ←/→ from them. */
const OWNS_ARROWS = [
  "input",
  "textarea",
  "select",
  '[contenteditable="true"]',
  '[role="dialog"]',
  '[role="group"]',
  '[role="radiogroup"]',
  '[role="toolbar"]',
  '[role="listbox"]',
  '[role="menu"]',
  '[role="grid"]',
  "[data-day-editor]",
].join(",")

/** -1 / 1 when the key event should step the focused month, otherwise 0. */
export function monthStepFromKey(e: KeyEventLike): -1 | 0 | 1 {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return 0
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return 0
  const t = e.target as TargetShape | null
  if (t) {
    const tag = t.tagName?.toUpperCase()
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable) return 0
    if (t.closest?.(OWNS_ARROWS)) return 0
  }
  return e.key === "ArrowRight" ? 1 : -1
}
