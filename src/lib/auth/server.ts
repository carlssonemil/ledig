import { createNeonAuth } from "@neondatabase/auth/next/server"

type Auth = ReturnType<typeof createNeonAuth>

let instance: Auth | undefined

function getAuth(): Auth {
  if (!instance) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL
    const secret = process.env.NEON_AUTH_COOKIE_SECRET
    if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not set")
    if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set")
    instance = createNeonAuth({ baseUrl, cookies: { secret } })
  }
  return instance
}

/** Lazy: env vars are validated on first use, not at import. */
export const auth: Auth = new Proxy({} as Auth, {
  get: (_t, prop) => Reflect.get(getAuth(), prop),
})
