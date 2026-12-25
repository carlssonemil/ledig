import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { todayStockholm } from "@/lib/stockholm"
import { readSettings } from "@/lib/vacation-state"
import { loadYearData, query } from "@/lib/year-data-loader"
import { defaultYear, parseView, parseYearParam } from "@/lib/year-window"
import { DashboardClient } from "./_components/dashboard-client"
import { EmptySetup } from "./_components/empty-setup"

export const dynamic = "force-dynamic"

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")

  const params = await searchParams
  const user = { name: session.user.name ?? "", email: session.user.email ?? "" }
  const settings = await readSettings(query, session.user.id)
  if (!settings) return <EmptySetup {...user} />

  const todayKey = todayStockholm()
  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const view = parseView(params.view, accrual)
  const year = parseYearParam(params.year) ?? defaultYear(view, accrual, todayKey)
  const data = await loadYearData(session.user.id, settings, year)

  return <DashboardClient {...user} todayKey={todayKey} year={year} view={view} data={data} />
}
