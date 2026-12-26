import { Tooltip } from "@base-ui/react/tooltip"
import { cn } from "@/lib/utils"

/** One tooltip is shared by many days: each `Tooltip.Trigger` with this handle hands over its lines (`dayLines`). */
export const createDayTooltip = () => Tooltip.createHandle<string[]>()

/** Milliseconds a pointer rests on a day before the tooltip shows. */
export const DAY_TOOLTIP_DELAY = 350

/** The tooltip itself. It's above dialogs, because days are also shown in them. */
export function DayTooltip({ handle }: { handle: ReturnType<typeof createDayTooltip> }) {
  return (
    <Tooltip.Root handle={handle}>
      {({ payload }) => (
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={8} className="pointer-events-none z-60">
            <Tooltip.Popup className="rounded-md bg-surface px-3 py-2 text-sm shadow-pop transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0">
              {payload?.map((line, i) => (
                <p key={i} className={cn("first-letter:uppercase", i === 0 ? "font-semibold" : "text-ink-mute")}>{line}</p>
              ))}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      )}
    </Tooltip.Root>
  )
}
