import { TreePalm } from "lucide-react"

export function AuthLogo() {
  return (
    <div className="mb-8 flex items-center gap-2.5">
      <TreePalm aria-hidden className="size-[26px] text-accent" strokeWidth={2} />
      <span
        className="font-serif text-[21px] leading-none tracking-[-0.02em] text-ink"
      >
        Semester
      </span>
    </div>
  )
}
