"use client"

import { useRef, type ReactNode } from "react"
import { Dialog as Primitive } from "@base-ui/react/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

const WIDTH = { sm: "sm:w-[400px]", md: "sm:w-[560px]", lg: "sm:w-[640px]" }

/** Decides where focus goes after closing. `true` means back to what had it before. */
export type FinalFocus = () => HTMLElement | boolean

/**
 * The one dialog of the app: centred on a big screen, a sheet at the bottom of a phone. Long content scrolls,
 * the footer stays put.
 */
export function Dialog({ open, onClose, title, hideTitle, size, footer, finalFocus, children }: {
  open: boolean
  onClose: () => void
  title: string
  /** For dialogs whose content starts with its own headline. The title is still read out. */
  hideTitle?: boolean
  size: keyof typeof WIDTH
  footer: ReactNode
  finalFocus?: FinalFocus
  children: ReactNode
}) {
  const popup = useRef<HTMLDivElement>(null)
  return (
    <Primitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Primitive.Portal>
        <Primitive.Backdrop className="fixed inset-0 z-40 bg-black/22 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/50" />
        <Primitive.Popup
          ref={popup}
          // The dialog itself, so that no field is opened with the phone keyboard and no button looks pre-pressed.
          initialFocus={popup}
          finalFocus={finalFocus}
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-surface shadow-pop outline-none transition-[opacity,translate,scale] duration-200 ease-out",
            "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[28px] max-sm:data-ending-style:translate-y-full max-sm:data-starting-style:translate-y-full",
            "sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[min(780px,calc(100dvh-48px))] sm:max-w-[calc(100vw-48px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-dialog",
            "sm:data-ending-style:scale-[0.98] sm:data-ending-style:opacity-0 sm:data-starting-style:scale-[0.98] sm:data-starting-style:opacity-0",
            WIDTH[size],
          )}
        >
          <Primitive.Title className={hideTitle ? "sr-only" : "px-5 pt-[22px] pb-1 text-2xl sm:px-6 sm:pt-6"}>{title}</Primitive.Title>
          <ScrollArea className={cn("px-5 pb-5 sm:px-6", hideTitle ? "pt-[22px] sm:pt-6" : "pt-3")}>{children}</ScrollArea>
          <div className={cn("px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5", !hideTitle && "border-t border-hairline sm:pt-3.5 sm:pb-3.5")}>{footer}</div>
        </Primitive.Popup>
      </Primitive.Portal>
    </Primitive.Root>
  )
}

/** The row of buttons at the bottom of a dialog, with an optional one to the left, or above when they don't all fit. */
export function DialogActions({ left, children }: { left?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-0.5 gap-y-2 sm:gap-x-1.5">
      {left}
      <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">{children}</div>
    </div>
  )
}
