import { cn } from "@/lib/utils"

const SPOKES = 8
const SECONDS = 0.8

/** The same as Stark's: spokes that light up in turn. Nothing rotates, so it can't wobble. */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className={cn("size-5 shrink-0", className)}>
      {Array.from({ length: SPOKES }, (_, i) => (
        <path
          key={i}
          d="M12 2.5v4.5"
          transform={`rotate(${(i * 360) / SPOKES} 12 12)`}
          // Without motion, the spokes stay at these strengths.
          opacity={0.2 + (0.8 * (i + 1)) / SPOKES}
          className="spoke motion-reduce:animate-none"
          style={{ animationDelay: `${((i - SPOKES) * SECONDS) / SPOKES}s`, animationDuration: `${SECONDS}s` }}
        />
      ))}
    </svg>
  )
}
