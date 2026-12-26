import { afterEach, describe, expect, it, vi } from "vitest"
import { auth } from "./server"

const getPool = vi.hoisted(() => vi.fn(() => { throw new Error("no database") }))
vi.mock("@/lib/db-tx", () => ({ getPool }))

afterEach(() => getPool.mockClear())

describe("login", () => {
  it("doesn't ask the database about someone without a login", async () => {
    expect(await auth.api.getSession({ headers: new Headers() })).toBeNull()
    expect(getPool).not.toHaveBeenCalled()
  })

  it("only allows Google, without trusting it to link accounts", () => {
    expect(Object.keys(auth.options.socialProviders)).toEqual(["google"])
    expect("emailAndPassword" in auth.options).toBe(false)
    expect("account" in auth.options).toBe(false)
  })

  it("returns to the login page when Google's answer can't be used", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const response = await auth.handler(new Request("http://localhost:3000/api/auth/callback/google?error=access_denied"))
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toMatch(/^\/sign-in\?error=/)
  })

  it("doesn't let anyone change their name or picture", async () => {
    const response = await auth.handler(new Request("http://localhost:3000/api/auth/update-user", { method: "POST", body: "{}" }))
    expect(response.status).toBe(404)
  })
})
