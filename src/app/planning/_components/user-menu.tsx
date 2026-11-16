"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth/client"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { useThemePreference } from "@/lib/use-theme-preference"
import type { ThemePreference } from "@/lib/theme"

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Ljust" },
  { value: "dark", label: "Mörkt" },
]

interface UserMenuProps {
  name: string
  email: string
}

export function UserMenu({ name, email }: UserMenuProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [themePref, setThemePref] = useThemePreference()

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
      <PopoverContent align="end" className="w-64 gap-3 p-3">
        <div className="min-w-0">
          {name.trim() && <p className="truncate text-sm font-semibold text-ink">{name}</p>}
          <p className="truncate text-xs text-ink-mute">{email}</p>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium text-ink-mute">Utseende</p>
          <ToggleGroupPrimitive
            value={[themePref]}
            onValueChange={(vals) => {
              if (vals.length > 0) setThemePref(vals[0] as ThemePreference)
            }}
            aria-label="Utseende"
            className="flex w-full gap-0.5 rounded-pill bg-hairline p-0.5"
          >
            {THEME_OPTIONS.map((o) => (
              <TogglePrimitive
                key={o.value}
                value={o.value}
                className="flex min-w-0 flex-1 items-center justify-center rounded-pill px-2 py-1.5 text-xs font-medium whitespace-nowrap text-ink-mute outline-none transition-all hover:text-ink focus-visible:ring-2 focus-visible:ring-accent data-[pressed]:bg-surface data-[pressed]:text-ink data-[pressed]:shadow-sh-1"
              >
                {o.label}
              </TogglePrimitive>
            ))}
          </ToggleGroupPrimitive>
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-warn">
            {error}
          </p>
        )}
        <Button variant="outline" size="sm" disabled={pending} onClick={handleSignOut} className="w-full">
          {pending ? "Loggar ut…" : "Logga ut"}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
