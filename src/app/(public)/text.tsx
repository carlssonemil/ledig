import type { ReactNode } from "react"
import { TextLink } from "@/components/text-link"

const CONTACT = "hello@emilcarlsson.se"

export const TRANSLATION = "This is a translation. The Swedish version applies if they differ."

/** `notes` are the date it was changed, and what applies to a translation. */
export const Title = ({ notes, children }: { notes: string[]; children: ReactNode }) => (
  <div className="settle">
    <h1 className="mb-2 text-[32px] leading-[1.12] sm:text-[38px]">{children}</h1>
    {notes.map((note) => <p key={note} className="text-[15px] text-ink-mute">{note}</p>)}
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
