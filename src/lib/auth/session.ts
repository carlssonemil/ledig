import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { auth } from "./server"

export type AuthUser = { id: string; name: string; email: string }

/** Null means signed out. A failed check throws, so that an outage never looks like a sign-out. */
export const getUser = cache(async (): Promise<AuthUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return null
  const { id, name, email } = session.user
  return { id, name, email }
})

/** For everything that needs a user. Sends signed-out people to the login page. */
export async function requireUser(): Promise<AuthUser> {
  return (await getUser()) ?? redirect("/sign-in")
}
