import Link from "next/link"
import { ProblemPage } from "@/components/problem-page"
import { buttonVariants } from "@/components/ui/button"
import { getCopy, pageTitle } from "@/lib/copy/server"

export const generateMetadata = pageTitle((copy) => copy.problem.missingPage)

export default async function NotFound() {
  const { problem, toStart } = await getCopy()
  return (
    <ProblemPage word="404" title={problem.missingTitle} text={problem.missingText}>
      <Link href="/" className={buttonVariants()}>{toStart}</Link>
    </ProblemPage>
  )
}
