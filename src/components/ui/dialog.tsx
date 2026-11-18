"use client"

import * as React from "react"
import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/lib/utils"

function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root {...props} />
}

function DialogPortal(props: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal {...props} />
}

function DialogBackdrop({ className, ...props }: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      className={cn(
        "fixed inset-0 z-50 bg-black/30 transition-opacity duration-150 ease-out data-starting-style:opacity-0 data-closed:opacity-0",
        className,
      )}
      {...props}
    />
  )
}

function DialogPopup({ className, ...props }: DialogPrimitive.Popup.Props) {
  return (
    <DialogPrimitive.Popup
      className={cn(
        "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-surface p-6 shadow-sh-pop outline-none transition-[opacity,scale] duration-150 ease-out data-starting-style:opacity-0 data-starting-style:scale-95 data-closed:opacity-0 data-closed:scale-95",
        className,
      )}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      className={cn("font-serif text-[30px] leading-[1.1] font-normal tracking-[-0.025em] text-ink", className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      className={cn("mt-1 text-sm text-ink-mute", className)}
      {...props}
    />
  )
}

function DialogClose({ className, ...props }: DialogPrimitive.Close.Props) {
  return (
    <DialogPrimitive.Close
      className={cn(
        "absolute right-5 top-5 rounded-md p-1 text-ink-mute transition-colors hover:bg-hairline hover:text-ink",
        className,
      )}
      {...props}
    />
  )
}

interface DialogContentProps extends DialogPrimitive.Popup.Props {
  title: string
  subtitle?: string
  /** Optional help text under the title; wired up as the dialog's accessible description. */
  description?: string
  /** No header and no padding: the children lay out the whole dialog and render their own DialogTitle. */
  bare?: boolean
  descriptionClassName?: string
}

function DialogContent({ title, subtitle, description, descriptionClassName, bare, className, children, ...props }: DialogContentProps) {
  if (bare) {
    return (
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup className={cn("p-0", className)} {...props}>
          <DialogClose aria-label="Stäng">
            <X className="size-4" />
          </DialogClose>
          {children}
        </DialogPopup>
      </DialogPortal>
    )
  }
  return (
    <DialogPortal>
      <DialogBackdrop />
      <DialogPopup className={className} {...props}>
        <div className="mb-5 pr-8">
          {subtitle && (
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-widest text-ink-mute">
              {subtitle}
            </p>
          )}
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription className={descriptionClassName}>{description}</DialogDescription>}
        </div>
        <DialogClose aria-label="Stäng">
          <X className="size-4" />
        </DialogClose>
        {children}
      </DialogPopup>
    </DialogPortal>
  )
}

export { Dialog, DialogContent, DialogDescription, DialogTitle }
