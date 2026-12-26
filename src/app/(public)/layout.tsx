import type { ReactNode } from "react"
import Link from "next/link"
import { TopBar } from "@/components/brand"
import { Footer } from "@/components/footer"
import { buttonVariants } from "@/components/ui/button"

// The footer shows the current year.
export const revalidate = 86400

/** Pages to read, open to everyone. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar>
        <Link href="/" className={buttonVariants({ variant: "quiet", size: "quiet", className: "-mr-3.5" })}>Till startsidan</Link>
      </TopBar>
      <main className="mx-auto max-w-[640px] px-5 pt-[22px] pb-14 sm:px-0 sm:pt-11">{children}</main>
      <Footer />
    </div>
  )
}
