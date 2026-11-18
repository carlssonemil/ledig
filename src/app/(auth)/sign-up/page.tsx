import { redirect } from "next/navigation"
import { hasActiveSession } from "@/lib/auth/server"
import { SunLogo } from "@/components/auth/sun-logo"
import { SignUpForm } from "./sign-up-form"

export default async function SignUpPage() {
  if (await hasActiveSession()) redirect("/planning")
  return (
    <div className="w-full max-w-[340px]">
      <SunLogo />
      <h1 className="mb-1.5 font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.025em] text-ink">Börja planera</h1>
      <p className="mb-8 text-sm text-ink-mute">Hela semesteråret på ett ställe.</p>

      <SignUpForm />
    </div>
  )
}
