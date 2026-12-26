import { createNeonAuth } from "@neondatabase/auth/next/server"

type Auth = ReturnType<typeof createNeonAuth>

let instance: Auth | undefined

function getAuth(): Auth {
  if (!instance) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL
    const secret = process.env.NEON_AUTH_COOKIE_SECRET
    if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not set")
    if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set")
    // The default, "strict", leaves the cookies out when Google sends people back, so nobody could log in.
    instance = createNeonAuth({ baseUrl, cookies: { secret, sameSite: "lax" } })
  }
  return instance
}

/** Lazy: env vars are validated on first use, not at import. */
export const auth: Auth = new Proxy({} as Auth, {
  get: (_t, prop) => Reflect.get(getAuth(), prop),
})

/**
 * Session check for pages the proxy does not cover (/sign-in).
 * When the session cache cookie has expired, `getSession` refreshes it and
 * Next throws because cookies can't be written while rendering. The proxy
 * re-mints the cookie on /planning, so treating that case as "signed out"
 * here is safe: the user just sees the form.
 */
export async function hasActiveSession(): Promise<boolean> {
  try {
    const { data } = await auth.getSession()
    return Boolean(data?.user)
  } catch {
    return false
  }
}
