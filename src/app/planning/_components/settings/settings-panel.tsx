import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { SettingsProblem, SettingsTab } from "./settings-state"
import { InlineError } from "@/components/ui/inline-error"

/**
 * Holds every tab's panel in ONE grid cell, so it is as tall as the tallest panel and the modal does not jump
 * when you switch tabs. It is also the scroll area (only used when the screen is shorter than that).
 * `overflow-x-hidden` matters: a `Switch` pads its click target 12px outside itself, and at the right edge of a
 * row that would otherwise add a horizontal scrollbar. The right padding keeps that click target inside.
 */
export function SettingsPanels({ children }: { children: ReactNode }) {
  return <div className="grid min-h-0 flex-1 grid-cols-1 overflow-x-hidden overflow-y-auto pr-3">{children}</div>
}

/**
 * One tab's content. Inactive panels stay mounted and keep their height but are `invisible`: not shown, not
 * focusable, not read by screen readers.
 */
export function SettingsPanel({ id, active, problem, children }: { id: SettingsTab; active: SettingsTab; problem: SettingsProblem | null; children: ReactNode }) {
  return (
    <div
      role="tabpanel"
      id={`settings-panel-${id}`}
      aria-labelledby={`settings-tab-${id}`}
      tabIndex={active === id ? 0 : -1}
      className={cn("col-start-1 row-start-1 min-w-0 outline-none", active !== id && "invisible")}
    >
      {problem?.tab === id && (
        <InlineError className="mb-4 text-sm">
          {problem.message}
        </InlineError>
      )}
      {children}
    </div>
  )
}
