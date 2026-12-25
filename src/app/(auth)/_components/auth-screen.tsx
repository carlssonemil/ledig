import type { ReactNode } from "react"
import { Banner } from "@/components/banner"
import { PalmBackdrop, Wordmark } from "@/components/brand"

/** Login and sign-up: the banner asks a question the app answers, the form is beside it (below on a phone). */
export function AuthScreen({ question, title, children }: { question: string; title: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1440px] content-start md:min-h-dvh md:grid-cols-2 md:content-stretch">
      <Banner className="flex min-h-[270px] flex-col pb-5 sm:pb-9 md:mr-0 md:mb-3 md:px-8">
        <PalmBackdrop className="top-[26px] -right-[50px] size-[270px] md:top-[70px] md:-right-[110px] md:size-[560px]" />
        <div className="relative flex h-16 items-center sm:h-[76px]"><Wordmark href="/" /></div>
        <p className="relative mt-auto max-w-[11ch] text-[34px] leading-[1.06] font-semibold tracking-heading text-balance md:text-5xl md:leading-[1.06]">{question}</p>
      </Banner>
      <main className="w-full px-5 py-7 md:max-w-[420px] md:self-center md:justify-self-center md:py-8">
        <h1 className="mb-6 text-[31px] leading-[1.12]">{title}</h1>
        {children}
      </main>
    </div>
  )
}
