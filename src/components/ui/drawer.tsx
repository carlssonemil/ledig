"use client"

import { Drawer as DrawerPrimitive } from "vaul"
import { cn } from "@/lib/utils"

const Drawer = DrawerPrimitive.Root
const DrawerPortal = DrawerPrimitive.Portal
const DrawerTitle = DrawerPrimitive.Title

function DrawerOverlay({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-ink/30 duration-200 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        className,
      )}
      {...props}
    />
  )
}

function DrawerContent({ className, children, ...props }: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-[var(--r-lg)] bg-surface pb-[env(safe-area-inset-bottom)]",
          className,
        )}
        {...props}
      >
        {/* Handle */}
        <div className="mx-auto mt-3 mb-1 h-1.5 w-10 rounded-full bg-hairline" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

export { Drawer, DrawerContent, DrawerTitle }
