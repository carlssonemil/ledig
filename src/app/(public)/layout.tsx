import type { ReactNode } from "react"
import Link from "next/link"
import { TopBar } from "@/components/brand"
import { Footer } from "@/components/footer"
import { buttonVariants } from "@/components/ui/button"
import { getCopy } from "@/lib/copy/server"

/** Pages to read, open to everyone. */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  const copy = await getCopy()
  return (
    <div className="mx-auto max-w-[1440px]">
      <TopBar>
        <Link href="/" className={buttonVariants({ variant: "quiet", size: "quiet", className: "-mr-3.5" })}>{copy.toStart}</Link>
      </TopBar>
      <main className="mx-auto max-w-[640px] px-5 pt-[22px] pb-14 sm:px-0 sm:pt-11">{children}</main>
      <Footer copy={copy} />
    </div>
  )
}
