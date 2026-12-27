import type { ReactNode } from "react"
import { Banner } from "@/components/banner"
import { PalmBackdrop } from "@/components/brand"

/** Login: the banner asks a question the app answers, the form is beside it (below on a phone). */
export function AuthScreen({ question, title, intro, children }: { question: string; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="grid content-start md:min-h-dvh md:grid-cols-2 md:content-stretch">
      <Banner className="min-h-[250px] px-[22px] py-7 sm:p-10 md:mr-0 md:mb-3">
        <PalmBackdrop className="-right-14 -bottom-12 size-[min(250px,58vw)] md:-right-[110px] md:-bottom-[90px] md:size-[min(620px,50vw)]" />
        <p className="settle relative max-w-[11ch] text-[34px] leading-[1.06] font-semibold tracking-heading text-balance md:text-5xl md:leading-[1.06]">{question}</p>
      </Banner>
      <main className="w-full px-5 py-7 md:max-w-[420px] md:self-center md:justify-self-center md:py-8">
        <div className="settle mb-7 [--delay:50ms]">
          <h1 className="text-[31px] leading-[1.12]">{title}</h1>
          <p className="mt-2 text-ink-mute">{intro}</p>
        </div>
        <div className="settle [--delay:100ms]">{children}</div>
      </main>
    </div>
  )
}
