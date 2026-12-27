"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { requireUser } from "@/lib/auth/session"
import { getCopy } from "@/lib/copy/server"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import { toCsv, toJson } from "@/lib/export-data"
import { withYearBatches } from "@/lib/saved-days"
import { todayStockholm } from "@/lib/stockholm"
import { MAX_REPORT_LENGTH, sendUserReport } from "@/lib/user-reports"
import { readMarks, readPlanned, readPools, readSettings } from "@/lib/vacation-state"
import { query } from "@/lib/year-data-loader"

/** The user's data as a spreadsheet and as a full copy. */
export async function exportDataAction(): Promise<{ csv: string; json: string } | { error: string }> {
  const user = await requireUser()
  const copy = await getCopy()
  try {
    const [settings, rows, planned, marks] = await Promise.all([
      readSettings(query, user.id),
      readPools(query, user.id),
      readPlanned(query, user.id),
      readMarks(query, user.id, "0001-01-01", "9999-12-31"),
    ])
    const pools = settings ? withYearBatches(rows, { planned, settings, todayKey: todayStockholm() }) : rows
    const data = { account: { name: user.name, email: user.email }, settings, pools, planned, marks }
    return { csv: toCsv(copy, data), json: toJson(data, new Date().toISOString()) }
  } catch (e) {
    reportServerError("exportDataAction", e)
    return { error: copy.errors.export }
  }
}

/** Ends every login but this one. */
export async function signOutOthersAction(): Promise<{ ok: true } | { error: string }> {
  await requireUser()
  try {
    await auth.api.revokeOtherSessions({ headers: await headers() })
    return { ok: true }
  } catch (e) {
    reportServerError("signOutOthersAction", e)
    return { error: (await getCopy()).errors.signOutOthers }
  }
}

/** Deletes the account and everything in it, or nothing. Redirects to the goodbye page when it worked. */
export async function deleteAccountAction(): Promise<{ error: string }> {
  const user = await requireUser()
  try {
    await withTransaction(async (tx) => {
      // First, because a batch can't be deleted while days use it. Everything else follows the user.
      await tx.query("DELETE FROM planned_days WHERE user_id = $1", [user.id])
      await tx.query(`DELETE FROM better_auth."user" WHERE id = $1`, [user.id])
    })
  } catch (e) {
    reportServerError("deleteAccountAction", e)
    return { error: (await getCopy()).errors.deleteAccount }
  }
  // Clears the cookies. The login itself went with the account.
  await auth.api.signOut({ headers: await headers() }).catch((e: unknown) => reportServerError("deleteAccountAction/cookies", e))
  redirect("/account-deleted")
}

/** Publishes what the user wrote as an issue on GitHub. */
export async function sendReportAction(text: string): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser()
  const { errors } = await getCopy()
  if (typeof text !== "string" || !text.trim()) return { error: errors.emptyReport }
  if (text.length > MAX_REPORT_LENGTH) return { error: errors.longReport(MAX_REPORT_LENGTH) }
  try {
    const sent = await sendUserReport({ userId: user.id, text, browser: (await headers()).get("user-agent") ?? "?" })
    return sent ? { ok: true } : { error: errors.manyReports }
  } catch (e) {
    reportServerError("sendReportAction", e)
    return { error: errors.report }
  }
}
