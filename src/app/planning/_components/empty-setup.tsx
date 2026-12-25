import Link from "next/link"
import { Wordmark } from "@/components/brand"
import { buttonVariants } from "@/components/ui/button"
import { AccountMenu } from "./account-menu"

/** Shown to someone who hasn't finished setup. */
export function EmptySetup({ name, email }: { name: string; email: string }) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-9">
      <header className="flex h-[76px] items-center justify-between">
        <Wordmark />
        <AccountMenu name={name} email={email} />
      </header>
      <main className="mx-auto grid max-w-[560px] justify-items-start gap-6 py-16">
        <div>
          <h1 className="mb-3 text-[32px] leading-[1.12] sm:text-[38px]">Tre frågor, sedan är året klart.</h1>
          <p className="text-ink-mute">Hur många dagar du får, vilka dagar du jobbar och om du har sparade dagar.</p>
        </div>
        <Link href="/onboarding" className={buttonVariants()}>Kom igång</Link>
      </main>
    </div>
  )
}
