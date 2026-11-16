import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { SunLogo } from "@/components/auth/sun-logo"
import { SignInForm } from "./sign-in-form"

export default async function SignInPage() {
  const { data: session } = await auth.getSession()
  if (session?.user) redirect("/planning")
  return (
    <div className="w-full max-w-[340px]">
      <SunLogo />
      <h1 className="mb-1.5 text-2xl font-semibold tracking-tight text-ink">Välkommen tillbaka</h1>
      <p className="mb-8 text-sm text-ink-mute">Logga in för att planera ditt år.</p>

      <SignInForm />
    </div>
  )
}
