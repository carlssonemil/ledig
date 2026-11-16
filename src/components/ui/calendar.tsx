"use client"

import * as React from "react"
import { DayPicker } from "react-day-picker"
import { sv } from "react-day-picker/locale"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

export function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={sv}
      weekStartsOn={1}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-4",
        month: "flex flex-col gap-4",
        month_caption: "flex justify-center relative items-center px-8 pointer-events-none mt-[4px]",
        caption_label: "text-sm font-medium text-ink",
        nav: "absolute inset-x-0 flex items-center justify-between px-1",
        button_previous: cn(
          "size-7 flex items-center justify-center rounded-md text-ink-mute hover:bg-bg hover:text-ink transition-colors",
        ),
        button_next: cn(
          "size-7 flex items-center justify-center rounded-md text-ink-mute hover:bg-bg hover:text-ink transition-colors",
        ),
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "text-ink-mute rounded-md w-8 font-normal text-[0.8rem] text-center",
        week: "flex w-full mt-1",
        day: "relative p-0 text-center",
        day_button: cn(
          "size-8 rounded-md text-sm font-normal text-ink transition-colors",
          "hover:bg-accent-soft hover:text-accent-ink",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        ),
        selected: "[&>button]:bg-accent [&>button]:text-on [&>button]:hover:bg-accent [&>button]:hover:text-on",
        today: "[&>button]:font-semibold [&>button]:text-accent",
        outside: "[&>button]:text-ink-mute/40 [&>button]:hover:text-ink-mute",
        disabled: "[&>button]:opacity-40 [&>button]:pointer-events-none",
        range_start: "[&>button]:bg-accent [&>button]:text-on [&>button]:rounded-l-md [&>button]:rounded-r-none",
        range_end: "[&>button]:bg-accent [&>button]:text-on [&>button]:rounded-r-md [&>button]:rounded-l-none",
        range_middle: "[&>button]:rounded-none [&>button]:bg-accent-soft [&>button]:text-accent-ink",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          ),
      }}
      {...props}
    />
  )
}
