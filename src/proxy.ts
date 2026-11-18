import { auth } from "@/lib/auth/server"

// Signed-out users are redirected to /sign-in (the sign-in page itself is never matched).
export default auth.middleware({ loginUrl: "/sign-in" })

// Server actions are POSTs to the page URL. The Neon middleware forwards the request method
// to the upstream `get-session` endpoint, which only accepts GET (405/415), so it concludes
// "no session" and 307-redirects every action to /sign-in. Actions authenticate themselves
// through `auth.getSession()`, so they are excluded here; page navigations still go through
// the proxy, which refreshes the session cookie.
// (The matcher must be a static literal; Next cannot analyse shared constants.)
export const config = {
  matcher: [
    { source: "/planning/:path*", missing: [{ type: "header", key: "next-action" }] },
    { source: "/onboarding/:path*", missing: [{ type: "header", key: "next-action" }] },
  ],
}
