"use client"

import { Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface StepperProps {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (v: number) => void
  /** What is being counted, e.g. "Semesterdagar per år". Gives the buttons and the group a name. */
  label?: string
  className?: string
}

export function Stepper({ value, min = 0, max = 999, step = 1, onChange, label, className }: StepperProps) {
  const decrement = () => onChange(Math.max(min, value - step))
  const increment = () => onChange(Math.min(max, value + step))

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-[10px] border border-hairline bg-surface p-[1px]",
        className,
      )}
    >
      <Button
        variant="ghost"
        onClick={decrement}
        disabled={value <= min}
        aria-label={label ? `Minska ${label.toLowerCase()}` : "Minska"}
        className="size-7 rounded-[7px] m-0.5"
      >
        <Minus className="size-4" />
      </Button>
      <span
        aria-live="polite"
        className="min-w-[2rem] grow select-none text-center text-sm font-medium text-ink px-1"
      >
        {value}
      </span>
      <Button
        variant="ghost"
        onClick={increment}
        disabled={value >= max}
        aria-label={label ? `Öka ${label.toLowerCase()}` : "Öka"}
        className="size-7 rounded-[7px] m-0.5"
      >
        <Plus className="size-4" />
      </Button>
    </div>
  )
}
