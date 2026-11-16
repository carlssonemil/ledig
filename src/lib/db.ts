import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

let client: NeonQueryFunction<false, false> | undefined

function getClient(): NeonQueryFunction<false, false> {
  if (!client) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error("DATABASE_URL is not set")
    client = neon(url)
  }
  return client
}

/** Lazy Neon client: env is validated on first query, so importing this module never throws (e.g. during `next build`). */
export const sql: NeonQueryFunction<false, false> = new Proxy(
  (() => {}) as unknown as NeonQueryFunction<false, false>,
  {
    apply: (_t, _this, args) => Reflect.apply(getClient() as never, undefined, args),
    get: (_t, prop) => Reflect.get(getClient(), prop),
  },
)
