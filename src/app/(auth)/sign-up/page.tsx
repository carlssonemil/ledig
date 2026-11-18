import { redirect } from "next/navigation"
import { hasActiveSession } from "@/lib/auth/server"
import { SunLogo } from "@/components/auth/sun-logo"
import { SignUpForm } from "./sign-up-form"

export default async function SignUpPage() {
  if (await hasActiveSession()) redirect("/planning")
  return (
    <div className="w-full max-w-[340px]">
      <SunLogo />
      <h1 className="mb-1.5 text-2xl font-semibold tracking-tight text-ink">Börja planera</h1>
      <p className="mb-8 text-sm text-ink-mute">Ditt år på en enda blick.</p>

      <SignUpForm />
    </div>
  )
}
