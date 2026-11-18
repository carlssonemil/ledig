import { redirect } from "next/navigation"
import { hasActiveSession } from "@/lib/auth/server"
import { AuthLogo } from "@/components/auth/auth-logo"
import { SignInForm } from "./sign-in-form"

export default async function SignInPage() {
  if (await hasActiveSession()) redirect("/planning")
  return (
    <div>
      <AuthLogo />
      <h1 className="mb-1.5 font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.025em] text-ink">Välkommen tillbaka</h1>
      <p className="mb-8 text-sm text-ink-mute">Logga in för att planera ditt år.</p>

      <SignInForm />
    </div>
  )
}
