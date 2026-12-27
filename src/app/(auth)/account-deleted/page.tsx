import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { getCopy, pageTitle } from "@/lib/copy/server"
import { AuthScreen } from "../_components/auth-screen"

export const generateMetadata = pageTitle((copy) => copy.goodbye.pageTitle, { robots: { index: false } })

/** Where people end up when they've deleted their account. */
export default async function AccountDeletedPage() {
  const { goodbye: say, toStart } = await getCopy()
  return (
    <AuthScreen question={say.question} title={say.title} intro={say.intro}>
      <div className="grid gap-2.5">
        <Link href="/" className={buttonVariants({ className: "h-[50px]" })}>{toStart}</Link>
        <Link href="/sign-in" className={buttonVariants({ variant: "quiet", className: "h-[50px] bg-field" })}>{say.again}</Link>
      </div>
    </AuthScreen>
  )
}
