import { AuthBackdrop } from "@/components/auth/auth-backdrop"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12">
      <AuthBackdrop />
      <div className="w-full max-w-[400px] rounded-xl border border-hairline bg-surface px-7 py-8 shadow-sh-pop sm:px-9 sm:py-9">{children}</div>
    </div>
  )
}
