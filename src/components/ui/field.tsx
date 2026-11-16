import { Field as FieldPrimitive } from "@base-ui/react/field"
import { cn } from "@/lib/utils"

function FieldRoot({
  className,
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Root>) {
  return (
    <FieldPrimitive.Root
      data-slot="field"
      className={cn("flex w-fit flex-col gap-1.5", className)}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Label>) {
  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      className={cn("block text-sm text-ink-mute tracking-wide", className)}
      {...props}
    />
  )
}

export { FieldRoot as Field, FieldLabel }
