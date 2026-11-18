import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { sql } from "@/lib/db"
import type { HalfDayRule } from "@/lib/holidays"
import { todayStockholm } from "@/lib/stockholm"
import { upcomingExpiries } from "@/lib/pool-expiry"
import { loadYearData, usablePools } from "@/lib/year-data-loader"
import { defaultYear, parseView, parseYearParam } from "@/lib/year-view"
import { Header } from "./_components/header"
import { DashboardClient } from "./_components/dashboard-client"
import { EmptySetup } from "./_components/empty-setup"
import type { PoolEntry } from "@/actions/settings"

export const dynamic = "force-dynamic"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect("/sign-in")

  const userId = session.user.id
  const params = await searchParams
  const email = session.user.email ?? ""
  const name = session.user.name ?? ""

  const [settings] = await sql`
    SELECT annual_days, accrual_day, accrual_month,
           working_days, half_days_enabled, half_day_rule_description,
           eves_are_full_days_off, onboarding_complete
    FROM user_settings
    WHERE user_id = ${userId}
    LIMIT 1
  `

  // Show empty setup state for users who have not finished onboarding
  if (!settings?.onboarding_complete) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="mx-auto max-w-[1536px] px-6 py-8">
          <Header name={name} email={email} />
          <EmptySetup />
        </div>
      </div>
    )
  }

  const workingDays = settings.working_days as number[]
  const accrualMonth = settings.accrual_month as number
  const accrualDay = settings.accrual_day as number
  const halfDaysEnabled = settings.half_days_enabled as boolean
  const halfDayRule = (settings.half_day_rule_description ?? "before_all") as HalfDayRule
  const evesAreFullDaysOff = (settings.eves_are_full_days_off ?? false) as boolean

  const todayKey = todayStockholm()
  const view = parseView(params.view, accrualMonth)
  const year = parseYearParam(params.year) ?? defaultYear(view, accrualMonth, accrualDay, todayKey)

  const [data, labelRows] = await Promise.all([
    loadYearData(
      userId,
      { accrualMonth, accrualDay, workingDays, halfDaysEnabled, halfDayRule, evesAreFullDaysOff },
      year,
      view,
      todayKey,
    ),
    sql`SELECT id::text AS id, label FROM vacation_day_pools WHERE user_id = ${userId} AND pool_type IN ('stored', 'extra')`,
  ])

  const labels = new Map(labelRows.map((r) => [r.id as string, (r.label as string | null) ?? null]))
  const settingsPools: PoolEntry[] = data.poolRows
    .filter((p) => p.poolType !== "normal")
    .map((p) => ({
      id: p.id,
      poolType: p.poolType as "stored" | "extra",
      label: labels.get(p.id) ?? null,
      dayCount: p.total,
      accrualDate: p.accrualDate,
      expiryDate: p.expiryDate,
    }))
    .sort((a, b) => a.poolType.localeCompare(b.poolType) || a.accrualDate.localeCompare(b.accrualDate))

  const { poolTypesAvailable } = usablePools(data.poolRows, todayKey)

  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-[1536px] px-6 py-8">
        <DashboardClient
          key={accrualMonth}
          userName={name}
          userEmail={email}
          initialDayMap={data.dayMap}
          initialPoolBreakdown={data.balance.poolBreakdown}
          poolTypesAvailable={poolTypesAvailable}
          initialYear={year}
          initialView={view}
          workingDays={workingDays}
          initialHolidayDates={data.holidayDates}
          expiries={upcomingExpiries(data.poolRows, todayKey)}
          todayKey={todayKey}
          balanceWindow={data.balanceWindow}
          holidayWarning={data.holidayWarning}
          settingsSnapshot={{
            annualDays: Number(settings.annual_days),
            accrualDay,
            accrualMonth,
            workingDays,
            halfDaysEnabled,
            halfDayRule,
            evesAreFullDaysOff,
          }}
          settingsPools={settingsPools}
        />
      </div>
    </div>
  )
}
