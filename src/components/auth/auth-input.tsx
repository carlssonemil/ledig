import { Field, FieldLabel } from "@/components/ui/field"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import { cn } from "@/lib/utils"

interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  /** Short helper line under the field, e.g. a password rule. */
  hint?: string
}

export function AuthInput({ label, hint, className, ...props }: AuthInputProps) {
  return (
    <Field className="w-full gap-[5px]">
      <FieldLabel className="text-[13px] font-semibold tracking-normal text-ink">{label}</FieldLabel>
      <FieldPrimitive.Control
        render={<input />}
        className={cn(
          "h-11 w-full rounded-[10px] border border-hairline-strong bg-surface px-3.5 text-sm text-ink outline-none",
          "placeholder:text-ink-mute/65",
          "focus:border-accent focus:ring-2 focus:ring-accent/15",
          "transition-colors duration-150",
          className,
        )}
        {...props}
      />
      {hint && <p className="mt-px text-xs text-ink-mute">{hint}</p>}
    </Field>
  )
}
