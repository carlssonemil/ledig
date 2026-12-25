import { unstable_rethrow } from "next/navigation"

/**
 * A server action that redirects also rejects in the browser, while the new page is on its way.
 * That isn't a failure, so it must not be shown as one.
 */
export function isRedirecting(error: unknown): boolean {
  try {
    unstable_rethrow(error)
    return false
  } catch {
    return true
  }
}
