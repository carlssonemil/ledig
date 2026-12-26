import { reportError } from "@/lib/monitoring/browser"

// Errors that nothing caught. Next.js runs this file before the page starts.
window.addEventListener("error", ({ error, message }) => reportError(error ?? new Error(message), { type: "onerror", handled: false }))
window.addEventListener("unhandledrejection", ({ reason }) => reportError(reason, { type: "onunhandledrejection", handled: false }))
