import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { todayStockholm } from "@/lib/stockholm"
import { readSettings } from "@/lib/vacation-state"
import { loadYearData, query } from "@/lib/year-data-loader"
import { defaultYear, parseView, parseYearParam } from "@/lib/year-window"
import { DashboardClient } from "./_components/dashboard-client"
import { EmptySetup } from "./_components/empty-setup"

export const dynamic = "force-dynamic"

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id: userId, name, email } = await requireUser()

  const params = await searchParams
  const user = { name, email }
  const settings = await readSettings(query, userId)
  if (!settings) return <EmptySetup {...user} copy={await getCopy()} />

  const todayKey = todayStockholm()
  const accrual = { month: settings.accrualMonth, day: settings.accrualDay }
  const view = parseView(params.view, accrual)
  const year = parseYearParam(params.year) ?? defaultYear(view, accrual, todayKey)
  const data = await loadYearData(userId, settings, year)

  return <DashboardClient {...user} todayKey={todayKey} year={year} view={view} data={data} />
}
