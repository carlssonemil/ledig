import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { TextLink } from "@/components/text-link"
import { InlineError } from "@/components/ui/inline-error"
import { hasActiveSession } from "@/lib/auth/server"
import { AuthScreen } from "../_components/auth-screen"
import { GoogleButton } from "./google-button"

export const metadata: Metadata = { title: "Logga in" }

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await hasActiveSession()) redirect("/planning")
  const { error, borttaget } = await searchParams
  return (
    <AuthScreen question="Hur många dagar har du kvar?" title="Logga in">
      <div className="grid gap-[18px]">
        {borttaget !== undefined && <p role="status" className="rounded-lg bg-cell-empty px-4 py-3">Ditt konto och allt i det är borttaget.</p>}
        <p className="text-ink-mute">Är du ny här skapas ditt konto första gången du loggar in.</p>
        {error !== undefined && <InlineError>Det gick inte att logga in. Försök igen.</InlineError>}
        <GoogleButton />
        <p className="text-sm text-pretty text-ink-mute">
          När du fortsätter godkänner du <TextLink href="/terms">villkoren</TextLink>. Så här hanterar Ledig dina{" "}
          <TextLink href="/privacy">personuppgifter</TextLink>.
        </p>
      </div>
    </AuthScreen>
  )
}
