import { redirect } from "next/navigation"
import { requireUser } from "@/lib/auth/session"
import { sql } from "@/lib/db"
import { todayStockholm } from "@/lib/stockholm"
import { SetupWizard } from "./_components/wizard"

export const dynamic = "force-dynamic"

export default async function OnboardingPage() {
  const { id: userId } = await requireUser()

  const rows = await sql`
    SELECT onboarding_complete FROM user_settings WHERE user_id = ${userId} LIMIT 1
  `
  if (rows[0]?.onboarding_complete) redirect("/planning")

  return <SetupWizard todayKey={todayStockholm()} />
}
