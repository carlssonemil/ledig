import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { AuthScreen } from "../_components/auth-screen"

export const metadata: Metadata = { title: "Kontot är borttaget", robots: { index: false } }

/** Where people end up when they've deleted their account. */
export default function AccountDeletedPage() {
  return (
    <AuthScreen question="Hej då!" title="Ditt konto är borttaget">
      <p className="mb-[18px] text-ink-mute">Allt du har planerat är också borta. Du är välkommen tillbaka när du vill.</p>
      <div className="grid gap-2.5">
        <Link href="/" className={buttonVariants({ className: "h-[50px]" })}>Till startsidan</Link>
        <Link href="/sign-in" className={buttonVariants({ variant: "quiet", className: "h-[50px] bg-field" })}>Skapa ett nytt konto</Link>
      </div>
    </AuthScreen>
  )
}
