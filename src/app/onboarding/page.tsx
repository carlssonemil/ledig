import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { sql } from "@/lib/db"
import { todayStockholm } from "@/lib/stockholm"
import { SetupWizard } from "./_components/wizard"

export const dynamic = "force-dynamic"

export default async function OnboardingPage() {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")

  const rows = await sql`
    SELECT onboarding_complete FROM user_settings WHERE user_id = ${session.user.id} LIMIT 1
  `
  if (rows[0]?.onboarding_complete) redirect("/planning")

  return <SetupWizard todayKey={todayStockholm()} />
}
