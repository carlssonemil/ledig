import type { ReactNode } from "react"
import { Banner } from "@/components/banner"
import { PalmBackdrop, TopBar } from "@/components/brand"
import { LanguageSelect } from "@/components/language-select"

/**
 * Login. On a big screen the banner asks a question the app answers, and the form is beside it. A phone has no banner,
 * and `phoneHead` can take the place of the title and intro there.
 */
export function AuthScreen({ question, title, intro, phoneHead, children }: { question: string; title: string; intro: string; phoneHead?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col md:grid md:grid-cols-2">
      <div className="md:hidden">
        <TopBar />
      </div>
      <Banner className="hidden sm:p-10 md:mr-0 md:mb-3 md:block">
        <PalmBackdrop className="-right-[110px] -bottom-[90px] size-[min(620px,50vw)]" />
        <p className="settle relative max-w-[11ch] text-5xl leading-[1.06] font-semibold tracking-heading text-balance">{question}</p>
      </Banner>
      <main className="mx-auto w-full max-w-[460px] px-5 pt-6 pb-8 md:max-w-[420px] md:self-center md:py-[72px]">
        {phoneHead && <div className="settle mb-8 md:hidden">{phoneHead}</div>}
        <div className={phoneHead ? "settle mb-7 max-md:hidden" : "settle mb-7"}>
          <h1 className="text-[31px] leading-[1.12]">{title}</h1>
          <p className="mt-2 text-ink-mute">{intro}</p>
        </div>
        <div className="settle [--delay:50ms]">{children}</div>
      </main>
      <LanguageSelect align="center" className="mt-auto self-center pb-3 text-[15px] text-ink-mute md:absolute md:right-9 md:bottom-5 md:pb-0" />
    </div>
  )
}
