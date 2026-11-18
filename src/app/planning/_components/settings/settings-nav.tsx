"use client"

import { useRef } from "react"
import { cn } from "@/lib/utils"
import { nextTab, SETTINGS_TABS, type SettingsTab } from "./settings-state"

const NAV_KEYS = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"]

interface SettingsNavProps {
  tab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
  /** Tabs that own an error; they get an ochre dot. */
  errorTabs: ReadonlySet<SettingsTab>
  /** Number of stored and extra pools, shown as a badge on the pools tab (hidden at 0). */
  poolCount: number
}

/**
 * One tab list in two looks: a segmented control under the title on small screens, a vertical sidebar list from `sm`.
 * Arrow keys, Home and End move (and select) the tab, as in the ARIA tabs pattern.
 */
export function SettingsNav({ tab, onTabChange, errorTabs, poolCount }: SettingsNavProps) {
  const refs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({})

  function onKeyDown(e: React.KeyboardEvent) {
    if (!NAV_KEYS.includes(e.key)) return
    const next = nextTab(tab, e.key)
    e.preventDefault()
    onTabChange(next)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Inställningar"
      aria-orientation="vertical"
      onKeyDown={onKeyDown}
      className="flex gap-0.5 rounded-pill bg-hairline p-0.5 sm:flex-col sm:rounded-none sm:bg-transparent sm:p-0"
    >
      {SETTINGS_TABS.map(({ id, label }) => {
        const selected = id === tab
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[id] = el
            }}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={selected}
            aria-controls={`settings-panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onTabChange(id)}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-pill px-2 py-1.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent",
              "sm:flex-none sm:justify-start sm:rounded-md sm:px-3 sm:py-2 sm:text-sm",
              selected ? "bg-surface text-ink shadow-sh-1" : "text-ink-mute hover:text-ink",
            )}
          >
            {label}
            {id === "pools" && poolCount > 0 && (
              <span className="rounded-pill bg-accent-soft px-1.5 text-[11px] font-semibold text-accent-ink tabular-nums sm:ml-auto">{poolCount}</span>
            )}
            {errorTabs.has(id) && <span role="img" aria-label="Fel" className={cn("size-2 shrink-0 rounded-full bg-warn", id !== "pools" || poolCount === 0 ? "sm:ml-auto" : "")} />}
          </button>
        )
      })}
    </div>
  )
}
