import { Pool, type PoolClient } from "@neondatabase/serverless"

export type Tx = {
  /** Parameterised query ($1, $2, ...) inside the transaction; resolves to the rows. */
  query: (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>
}

let pool: Pool | undefined

/** Lazy WebSocket pool, for transactions and the login. Uses the global WebSocket of Node 22+. */
export function getPool(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error("DATABASE_URL is not set")
    pool = new Pool({ connectionString: url })
    pool.on("error", (e: Error) => console.error("[db-tx] idle client error", e))
  }
  return pool
}

/** Runs `fn` in one transaction: COMMIT when it resolves, ROLLBACK when it throws. */
export async function withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const client: PoolClient = await getPool().connect()
  try {
    await client.query("BEGIN")
    const result = await fn({ query: async (text, params) => (await client.query(text, params)).rows })
    await client.query("COMMIT")
    return result
  } catch (e) {
    try {
      await client.query("ROLLBACK")
    } catch {
      // connection already broken; the original error is what matters
    }
    throw e
  } finally {
    client.release()
  }
}
