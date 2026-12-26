import type { ReactNode } from "react"
import { TextLink } from "@/components/text-link"

const CONTACT = "hello@emilcarlsson.se"

export const Title = ({ updated, children }: { updated: string; children: ReactNode }) => (
  <div className="settle">
    <h1 className="text-[32px] leading-[1.12] sm:text-[38px]">{children}</h1>
    <p className="mt-2 text-[15px] text-ink-mute">Uppdaterad {updated}</p>
  </div>
)

/** They all arrive together, so that nobody has to wait for a paragraph. */
export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="settle mt-9 grid gap-3 leading-[1.55] text-pretty [--delay:50ms]">
    <h2 className="text-[22px] leading-[1.25]">{title}</h2>
    {children}
  </section>
)

export const List = ({ children }: { children: ReactNode }) => <ul className="grid list-disc gap-2 pl-5 marker:text-ink-mute">{children}</ul>

export const Contact = () => <TextLink href={`mailto:${CONTACT}`}>{CONTACT}</TextLink>
