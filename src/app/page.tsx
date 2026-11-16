import { LandingNav } from "./_components/landing/nav"
import { LandingHero } from "./_components/landing/hero"
import { LandingFooter } from "./_components/landing/footer"

// Static page that shows the current year in the footer: refresh daily.
export const revalidate = 86400

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg font-sans">
      <LandingNav />
      <main className="flex flex-1 flex-col">
        <LandingHero />
      </main>
      <LandingFooter />
    </div>
  )
}
