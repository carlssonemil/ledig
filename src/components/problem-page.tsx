import type { ReactNode } from "react"
import { TopBar } from "@/components/brand"

/** A whole page with one message and a way out. */
export function ProblemPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar />
      <main className="mx-auto grid max-w-[600px] justify-items-start gap-6 px-5 py-16">
        <div>
          <h1 className="mb-3 text-[32px] leading-[1.12] sm:text-[38px]">{title}</h1>
          <p className="text-ink-mute">{text}</p>
        </div>
        {children}
      </main>
    </div>
  )
}
