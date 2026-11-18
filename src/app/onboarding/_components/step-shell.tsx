import type { ReactNode } from "react"

interface StepShellProps {
  title: string
  description: string
  children: ReactNode
}

/** Plain layout shared by every onboarding step: heading, one line of help, then the fields. No card. */
export function StepShell({ title, description, children }: StepShellProps) {
  return (
    <div>
      {/* tabIndex -1: the wizard moves focus here on step change so screen readers announce the new step. */}
      <h1 tabIndex={-1} className="mb-2 font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.025em] text-ink outline-none">
        {title}
      </h1>
      <p className="mb-8 text-ink-mute">{description}</p>
      {children}
    </div>
  )
}
