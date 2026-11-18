import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { Alert } from "./alert"
import { FormCard } from "./form-card"

describe("Alert", () => {
  it("renders an alert with title and body, in the warn color and never red", () => {
    const html = renderToString(<Alert title="Inte tillräckligt med dagar">Du behöver 41</Alert>)
    expect(html).toContain('role="alert"')
    expect(html).toContain("Inte tillräckligt med dagar")
    expect(html).toContain("Du behöver 41")
    expect(html).toContain("text-warn")
    expect(html).not.toMatch(/red-\d|#f00/i)
  })
})

describe("FormCard", () => {
  it("is a neutral card: titled, hairline border, no accent tint", () => {
    const html = renderToString(<FormCard title="Nya extra dagar">x</FormCard>)
    expect(html).toContain('data-slot="form-card"')
    expect(html).toContain("Nya extra dagar")
    expect(html).not.toContain("accent-soft")
  })
})
