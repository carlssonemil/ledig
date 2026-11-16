"use client"

import * as React from "react"
import { format, parseISO } from "date-fns"
import { sv } from "date-fns/locale"
import type { DateRange } from "react-day-picker"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const TRIGGER_CLASS =
  "cursor-pointer inline-flex h-9 w-full items-center justify-start gap-2 rounded-[10px] border border-hairline bg-surface px-3 text-sm text-ink transition-colors hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50"

interface DatePickerProps {
  /** What the date is for, e.g. "Utgångsdatum". Prefixed to the trigger's accessible name. */
  label?: string
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  hideYear?: boolean
}

interface DateRangePickerProps {
  label?: string
  from: string | null
  to: string | null
  onChange: (from: string | null, to: string | null) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}

export function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = "Välj datumintervall",
  className,
  disabled,
  label: fieldLabel,
}: DateRangePickerProps) {
  const range: DateRange = {
    from: from ? parseISO(from) : undefined,
    to: to ? parseISO(to) : undefined,
  }

  function handleSelect(selected: DateRange | undefined) {
    onChange(
      selected?.from ? format(selected.from, "yyyy-MM-dd") : null,
      selected?.to ? format(selected.to, "yyyy-MM-dd") : null,
    )
  }

  const label =
    from && to
      ? `${format(parseISO(from), "d MMM yyyy", { locale: sv })} – ${format(parseISO(to), "d MMM yyyy", { locale: sv })}`
      : from
        ? `${format(parseISO(from), "d MMM yyyy", { locale: sv })} – …`
        : null

  return (
    <Popover>
      <PopoverTrigger
        disabled={disabled}
        aria-label={fieldLabel ? `${fieldLabel}: ${label ?? placeholder}` : undefined}
        className={cn(
          TRIGGER_CLASS,
          !label && "text-ink-mute",
          className,
        )}
      >
        <CalendarIcon aria-hidden className="size-4 shrink-0 text-ink-mute" />
        {label ?? placeholder}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={range}
          onSelect={handleSelect}
          numberOfMonths={2}
        />
      </PopoverContent>
    </Popover>
  )
}

export function DatePicker({ value, onChange, placeholder = "Välj datum", className, disabled, hideYear, label: fieldLabel }: DatePickerProps) {
  const selected = value ? parseISO(value) : undefined
  const text = value ? format(parseISO(value), hideYear ? "d MMMM" : "d MMM yyyy", { locale: sv }) : placeholder

  function handleSelect(date: Date | undefined) {
    onChange(date ? format(date, "yyyy-MM-dd") : null)
  }

  return (
    <Popover>
      <PopoverTrigger
        disabled={disabled}
        aria-label={fieldLabel ? `${fieldLabel}: ${text}` : undefined}
        className={cn(
          TRIGGER_CLASS,
          !value && "text-ink-mute",
          className,
        )}
      >
        <CalendarIcon aria-hidden className="size-4 shrink-0 text-ink-mute" />
        {text}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={handleSelect}
        />
      </PopoverContent>
    </Popover>
  )
}
