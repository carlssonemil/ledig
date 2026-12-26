import Link from "next/link"
import { TopBar } from "@/components/brand"
import { buttonVariants } from "@/components/ui/button"
import { AccountMenu } from "./account-menu"

/** Shown to someone who hasn't finished setup. */
export function EmptySetup({ name, email }: { name: string; email: string }) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar><AccountMenu name={name} email={email} /></TopBar>
      <main className="mx-auto grid max-w-[600px] justify-items-start gap-6 px-5 py-16">
        <div className="settle">
          <h1 className="mb-3 text-[32px] leading-[1.12] sm:text-[38px]">Tre frågor, sedan är året klart.</h1>
          <p className="text-ink-mute">Hur många dagar du får, vilka dagar du jobbar och om du har sparade dagar.</p>
        </div>
        <Link href="/onboarding" className={buttonVariants({ className: "settle [--delay:50ms]" })}>Kom igång</Link>
      </main>
    </div>
  )
}
