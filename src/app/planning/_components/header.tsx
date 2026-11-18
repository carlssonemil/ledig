"use client"

import { Plus, Settings, TreePalm } from "lucide-react"
import { Button } from "@/components/ui/button"
import { UserMenu } from "./user-menu"

interface HeaderProps {
  name: string
  email: string
  onSettingsClick?: () => void
  onPlanClick?: () => void
}

export function Header({ name, email, onSettingsClick, onPlanClick }: HeaderProps) {
  return (
    <header className="mb-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <TreePalm aria-hidden className="size-[22px] text-accent" strokeWidth={2} />
        <span className="font-serif text-[21px] leading-none tracking-[-0.02em] text-ink">Semester</span>
      </div>
      <div className="flex items-center gap-1.5">
        {onPlanClick && (
          <Button rounded="pill" size="lg" className="mr-1 bg-ink px-4 text-bg hover:opacity-90" onClick={onPlanClick}>
            <Plus aria-hidden className="size-3.5" strokeWidth={2.5} />
            <span className="hidden sm:inline">Planera semester</span>
            <span className="sm:hidden">Planera</span>
          </Button>
        )}
        {onSettingsClick && (
          <Button variant="ghost" size="icon" aria-label="Inställningar" onClick={onSettingsClick}>
            <Settings aria-hidden className="size-[18px]" />
          </Button>
        )}
        <UserMenu name={name} email={email} />
      </div>
    </header>
  )
}
