import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/** Also used on links that look like buttons. */
export const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md whitespace-nowrap transition-[background-color,filter,opacity,scale] not-disabled:active:scale-[0.97] disabled:opacity-35 aria-busy:opacity-100 [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary font-semibold tracking-[-0.02em] text-on-primary enabled:hover:brightness-95",
        banner: "bg-banner-btn font-semibold tracking-[-0.02em] text-on-banner-btn hover:opacity-90",
        quiet: "font-medium enabled:hover:bg-[color-mix(in_srgb,currentColor_9%,transparent)] [a]:hover:bg-[color-mix(in_srgb,currentColor_9%,transparent)]",
        square: "bg-field text-xl leading-none enabled:hover:bg-[color-mix(in_srgb,var(--field)_88%,var(--ink))]",
        soft: "bg-field font-medium enabled:hover:bg-[color-mix(in_srgb,var(--field)_88%,var(--ink))]",
        icon: "text-ink-mute enabled:hover:bg-field enabled:hover:text-ink",
      },
      size: { md: "h-11 px-5", quiet: "h-11 px-3.5", lg: "h-[54px] px-7 text-[17px]", square: "size-10 p-0" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
)

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Work is under way: a spinner takes the label's place, and the button can't be pressed again. */
    pending?: boolean
  }

export function Button({ className, variant, size, pending, disabled, children, ...props }: ButtonProps) {
  const fallback = variant === "quiet" ? "quiet" : variant === "square" || variant === "icon" ? "square" : "md"
  return (
    <button
      type="button"
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(buttonVariants({ variant, size: size ?? fallback }), className)}
      {...props}
    >
      {pending ? (
        <>
          {/* Keeps the button's width, and its name for screen readers */}
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
          <Spinner className="absolute" />
        </>
      ) : (
        children
      )}
    </button>
  )
}
