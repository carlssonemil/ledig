import type { ReactNode } from "react"
import type { CurrentSettings, SettingsInput, SettingsProblem } from "@/lib/settings-check"

/** The settings dialog and the setup share these fields: they show a draft and hand back a changed one. */
export type FieldsProps = {
  draft: SettingsInput
  onChange: (next: SettingsInput) => void
  /** What is saved and planned today: it sets the lower limits. */
  current: CurrentSettings
  todayKey: string
  /** A problem with one of the batches. */
  problem?: SettingsProblem | null
}

export function Section({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <section className="pt-[26px]">
      <h3 className="mb-1 text-lg tracking-[-0.035em]">{title}</h3>
      {help && <p className="mb-1.5 text-[15px] text-ink-mute">{help}</p>}
      {children}
    </section>
  )
}

/** A line with a name to the left and a control to the right. */
export function Row({ children }: { children: ReactNode }) {
  return <div className="flex min-h-16 items-center justify-between gap-4 border-hairline py-2.5 [&+&]:border-t">{children}</div>
}

export const Help = ({ children }: { children: ReactNode }) => <span className="block text-sm leading-[1.4] text-ink-mute">{children}</span>
