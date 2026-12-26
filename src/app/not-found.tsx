import type { Metadata } from "next"
import Link from "next/link"
import { ProblemPage } from "@/components/problem-page"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = { title: "Sidan finns inte" }

export default function NotFound() {
  return (
    <ProblemPage word="404" title="Sidan finns inte." text="Den kan ha flyttats, eller så är adressen fel.">
      <Link href="/" className={buttonVariants()}>Till startsidan</Link>
    </ProblemPage>
  )
}
