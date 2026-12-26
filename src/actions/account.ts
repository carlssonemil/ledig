"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/server"
import { reportServerError } from "@/lib/monitoring/server"
import { withTransaction } from "@/lib/db-tx"
import { toCsv, toJson } from "@/lib/export-data"
import { MAX_REPORT_LENGTH, sendUserReport } from "@/lib/user-reports"
import { readMarks, readPlanned, readPools, readSettings } from "@/lib/vacation-state"
import { query } from "@/lib/year-data-loader"

/** Asks the auth server: a cached login works for five minutes after it was ended. */
async function requireFreshSession() {
  const { data } = await auth.getSession({ query: { disableCookieCache: "true" } })
  if (!data?.user || !data.session) redirect("/sign-in")
  return data
}

/** The user's data as a spreadsheet and as a full copy. */
export async function exportDataAction(): Promise<{ csv: string; json: string } | { error: string }> {
  const { user } = await requireFreshSession()
  try {
    const [settings, pools, planned, marks] = await Promise.all([
      readSettings(query, user.id),
      readPools(query, user.id),
      readPlanned(query, user.id),
      readMarks(query, user.id, "0001-01-01", "9999-12-31"),
    ])
    const data = { account: { name: user.name, email: user.email }, settings, pools, planned, marks }
    return { csv: toCsv(data), json: toJson(data, new Date().toISOString()) }
  } catch (e) {
    reportServerError("exportDataAction", e)
    return { error: "Det gick inte att hämta dina uppgifter. Försök igen." }
  }
}

/** Ends every login but this one. */
export async function signOutOthersAction(): Promise<{ ok: true } | { error: string }> {
  const { user, session } = await requireFreshSession()
  try {
    await query(`DELETE FROM neon_auth.session WHERE "userId" = $1 AND id <> $2`, [user.id, session.id])
    return { ok: true }
  } catch (e) {
    reportServerError("signOutOthersAction", e)
    return { error: "Det gick inte att logga ut de andra enheterna. Försök igen." }
  }
}

/** Deletes the account and everything in it, or nothing. Redirects to the login page when it worked. */
export async function deleteAccountAction(): Promise<{ error: string }> {
  const { user } = await requireFreshSession()
  try {
    await withTransaction(async (tx) => {
      // First, because a batch can't be deleted while days use it. Everything else follows the user.
      await tx.query("DELETE FROM planned_days WHERE user_id = $1", [user.id])
      await tx.query(`DELETE FROM neon_auth."user" WHERE id = $1`, [user.id])
    })
  } catch (e) {
    reportServerError("deleteAccountAction", e)
    return { error: "Det gick inte att ta bort kontot. Försök igen." }
  }
  // Clears the cookies. The login itself went with the account.
  await auth.signOut().catch((e: unknown) => reportServerError("deleteAccountAction/cookies", e))
  redirect("/sign-in?borttaget")
}

/** Publishes what the user wrote as an issue on GitHub. */
export async function sendReportAction(text: string): Promise<{ ok: true } | { error: string }> {
  const { user } = await requireFreshSession()
  if (typeof text !== "string" || !text.trim()) return { error: "Skriv vad som hände." }
  if (text.length > MAX_REPORT_LENGTH) return { error: `Texten får vara högst ${MAX_REPORT_LENGTH} tecken.` }
  try {
    const sent = await sendUserReport({ userId: user.id, text, browser: (await headers()).get("user-agent") ?? "okänd" })
    return sent ? { ok: true } : { error: "Du har redan skickat flera i dag. Försök igen i morgon." }
  } catch (e) {
    reportServerError("sendReportAction", e)
    return { error: "Det gick inte att skicka. Försök igen om en stund." }
  }
}
