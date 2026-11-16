import { auth } from "@/lib/auth/server"

// Signed-out users are redirected to /sign-in (the sign-in page itself is never matched).
export default auth.middleware({ loginUrl: "/sign-in" })

export const config = {
  matcher: ["/planning/:path*", "/onboarding/:path*"],
}
