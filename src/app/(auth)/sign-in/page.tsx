import { redirect } from "next/navigation"
import { TextLink } from "@/components/text-link"
import { InlineError } from "@/components/ui/inline-error"
import { getUser } from "@/lib/auth/session"
import { getCopy, pageTitle } from "@/lib/copy/server"
import { AuthScreen } from "../_components/auth-screen"
import { GoogleButton } from "./google-button"

export const generateMetadata = pageTitle((copy) => copy.signIn.title)

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await getUser()) redirect("/planning")
  const { error } = await searchParams
  const { signIn: say } = await getCopy()
  const [before, terms, between, privacy, after] = say.legal
  return (
    <AuthScreen
      question={say.question}
      title={say.title}
      intro={say.intro}
      phoneHead={
        <>
          <h1 className="text-[34px] leading-[1.06]">{say.question}</h1>
          {/* The tiles from setup, with as many left as in the example on the landing page */}
          <div aria-hidden className="mt-[22px] grid grid-cols-10 gap-[5px]">
            {Array.from({ length: 25 }, (_, i) => (
              <i key={i} className={i < 9 ? "tile kind-normal" : "tile bg-field"} />
            ))}
          </div>
        </>
      }
    >
      <div className="grid gap-4">
        {error !== undefined && <InlineError>{say.failed}</InlineError>}
        <GoogleButton />
        <p className="text-ink-mute md:hidden">{say.intro}</p>
        <p className="text-sm text-pretty text-ink-mute">
          {before}<TextLink href="/terms">{terms}</TextLink>{between}<TextLink href="/privacy">{privacy}</TextLink>{after}
        </p>
      </div>
    </AuthScreen>
  )
}
