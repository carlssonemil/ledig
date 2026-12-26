import { withSentryConfig } from "@sentry/nextjs/config"

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Otherwise `next dev` writes an AGENTS.md. The guidance for agents is in CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Login and sign-up became one page when Google login came.
  redirects: async () => [{ source: "/sign-up", destination: "/sign-in", permanent: true }],
}

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Lets Sentry show our own code instead of the compressed version. Only production has the token.
  // `delete` keeps the source maps off the public site.
  sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN), delete: true },
  // Would send the names and email addresses in the git history
  release: { create: false, setCommits: false },
  // Only for performance numbers, which Ledig doesn't collect
  buildTimeInstrumentation: false,
  routeManifestInjection: false,
  telemetry: false,
  silent: true,
})
