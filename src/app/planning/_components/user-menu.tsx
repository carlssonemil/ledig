"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { LogOut, Monitor, Moon, Sun } from "lucide-react"
import { cn } from "@/lib/utils"
import { authClient } from "@/lib/auth/client"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { useThemePreference } from "@/lib/use-theme-preference"
import type { ThemePreference } from "@/lib/theme"
import { InlineError } from "@/components/ui/inline-error"

const THEME_OPTIONS = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Ljust", icon: Sun },
  { value: "dark", label: "Mörkt", icon: Moon },
] as const satisfies readonly { value: ThemePreference; label: string; icon: unknown }[]

interface UserMenuProps {
  name: string
  email: string
}

export function UserMenu({ name, email }: UserMenuProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [themePref, setThemePref] = useThemePreference()

  const activeIndex = Math.max(0, THEME_OPTIONS.findIndex((o) => o.value === themePref))
  const initial = (name.trim() || email.trim()).charAt(0).toUpperCase() || "?"

  async function handleSignOut() {
    setPending(true)
    setError(null)
    try {
      const result = await authClient.signOut()
      if (result?.error) throw new Error(result.error.message)
      router.push("/sign-in")
      router.refresh()
    } catch {
      setError("Det gick inte att logga ut. Försök igen.")
      setPending(false)
    }
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Användarmeny"
        className="flex size-8 cursor-pointer items-center justify-center rounded-pill bg-accent-soft text-sm font-semibold text-accent-ink outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {initial}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        // Mouse/touch opens leave focus on the popup; only keyboard opens move it to the first control, so no ring flashes on click.
        initialFocus={(openType) => openType === "keyboard"}
        className="w-64 gap-0 overflow-hidden rounded-lg border border-hairline p-0 shadow-sh-pop ring-0"
      >
        <div className="flex flex-col gap-3 px-4 pt-4 pb-3.5">
          <div className="min-w-0">
            {name.trim() && <p className="truncate font-serif text-xl leading-tight text-ink">{name}</p>}
            <p className={cn("truncate text-xs text-ink-mute", name.trim() && "mt-0.5")}>{email}</p>
          </div>
          <ToggleGroupPrimitive
            value={[themePref]}
            onValueChange={(vals) => {
              if (vals.length > 0) setThemePref(vals[0] as ThemePreference)
            }}
            aria-label="Utseende"
            className="relative grid grid-cols-3 rounded-pill bg-hairline p-0.5"
          >
            <div
              aria-hidden="true"
              className="absolute inset-y-0.5 left-0.5 w-[calc(33.333%-1.33px)] rounded-pill bg-surface shadow-sh-1 transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            />
            {THEME_OPTIONS.map((o) => (
              <TogglePrimitive
                key={o.value}
                value={o.value}
                className="relative z-10 flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-1.5 py-1.5 text-xs font-medium whitespace-nowrap text-ink-mute outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-accent data-[pressed]:text-ink"
              >
                <o.icon aria-hidden="true" className="size-3.5 shrink-0" />
                {o.label}
              </TogglePrimitive>
            ))}
          </ToggleGroupPrimitive>
        </div>
        <div className="border-t border-hairline bg-bg-sunk p-1.5">
          {error && (
            <InlineError className="px-2.5 pt-1 pb-1.5 text-xs">
              {error}
            </InlineError>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink outline-none transition-colors hover:bg-hairline focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-60"
          >
            <LogOut aria-hidden="true" className="size-4 text-ink-mute" />
            {pending ? "Loggar ut…" : "Logga ut"}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
