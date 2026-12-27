import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { getUser } from "@/lib/auth/session"
import { en } from "@/lib/copy/en"
import { getCopy } from "@/lib/copy/server"
import { sv } from "@/lib/copy/sv"
import { reportServerError } from "@/lib/monitoring/server"
import LandingPage from "./page"

vi.mock("@/lib/copy/server", () => ({ getCopy: vi.fn() }))
vi.mock("@/lib/auth/session", () => ({ getUser: vi.fn() }))
vi.mock("@/lib/monitoring/server", () => ({ reportServerError: vi.fn() }))

/** Where each button that leads into the app goes. */
async function buttons() {
  const html = renderToStaticMarkup(await LandingPage())
  return [...html.matchAll(/<a[^>]*href="(\/sign-in|\/planning)"[^>]*>(.*?)<\/a>/g)].map(([, href, content]) => [content.replace(/<[^>]+>/g, ""), href])
}

const SIGNED_OUT = [["Logga in", "/sign-in"], ["Kom igång", "/sign-in"], ["Planera ditt eget år", "/sign-in"]]

describe("the landing page's buttons", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCopy).mockResolvedValue(sv)
  })

  it("invite a visitor to log in", async () => {
    vi.mocked(getUser).mockResolvedValue(null)
    expect(await buttons()).toEqual(SIGNED_OUT)
  })
  it("are in the visitor's language", async () => {
    vi.mocked(getUser).mockResolvedValue(null)
    vi.mocked(getCopy).mockResolvedValue(en)
    expect((await buttons()).map(([text]) => text)).toEqual(["Log in", "Get started", "Plan your own year"])
  })
  it("lead someone logged in to their year", async () => {
    vi.mocked(getUser).mockResolvedValue({ id: "1", name: "Test", email: "test@example.com" })
    expect(await buttons()).toEqual([["Ditt år", "/planning"], ["Fortsätt planera", "/planning"], ["Till ditt eget år", "/planning"]])
  })
  it("look logged out when the login can't be checked, and the error is reported", async () => {
    const error = new Error("no database")
    vi.mocked(getUser).mockRejectedValue(error)
    expect(await buttons()).toEqual(SIGNED_OUT)
    expect(reportServerError).toHaveBeenCalledWith("LandingPage", error)
  })
})
