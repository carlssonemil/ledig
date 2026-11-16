"use client"

import { useRef } from "react"
import { cn } from "@/lib/utils"

export interface RadioOption<T extends string> {
  value: T
  label: string
  description: string
}

interface RadioCardsProps<T extends string> {
  options: readonly RadioOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name of the group (or use `aria-labelledby`). */
  "aria-label"?: string
  "aria-labelledby"?: string
  className?: string
}

export function RadioCards<T extends string>({
  options,
  value,
  onChange,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: RadioCardsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const move = (from: number, delta: number) => {
    const next = (from + delta + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") move(i, 1)
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") move(i, -1)
    else if (e.key === "Home") move(i, -i)
    else if (e.key === "End") move(i, options.length - 1 - i)
    else return
    e.preventDefault()
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn("overflow-hidden rounded-lg border border-hairline", className)}
    >
      {options.map((option, i) => {
        const isSelected = option.value === value
        const isLast = i === options.length - 1
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              !isLast && "border-b border-hairline",
              isSelected ? "bg-accent-soft" : "bg-surface hover:bg-bg-sunk",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                isSelected ? "border-accent bg-accent" : "border-ink-mute/40 bg-transparent",
              )}
            >
              {isSelected && <span className="size-1.5 rounded-full bg-on" />}
            </span>
            <div>
              <p className="text-sm font-medium text-ink">{option.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-mute">{option.description}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
