import { describe, expect, it } from "vitest"
import type { PoolEntry } from "@/actions/settings"
import {
  buildPoolUpdates,
  expiresSoon,
  initialPoolsDraft,
  poolDisplayName,
  restoreBlockedPools,
  validatePoolFields,
  validatePoolsDraft,
} from "./pool-draft"

const stored: PoolEntry = { id: "s1", poolType: "stored", label: null, dayCount: 5, accrualDate: "2025-04-01", expiryDate: null }
const extra: PoolEntry = { id: "e1", poolType: "extra", label: "Övertid", dayCount: 2, accrualDate: "2026-01-01", expiryDate: "2026-12-01" }

describe("poolDisplayName", () => {
  it("names unlabelled stored pools after their year", () => {
    expect(poolDisplayName(stored)).toBe("Sparade dagar 2025")
    expect(poolDisplayName(extra)).toBe("Övertid")
    expect(poolDisplayName({ ...extra, label: "  " })).toBe("Extra dagar")
  })
})

describe("expiresSoon", () => {
  it("is true from today through 30 days ahead", () => {
    expect(expiresSoon("2026-11-16", "2026-11-16")).toBe(true)
    expect(expiresSoon("2026-12-16", "2026-11-16")).toBe(true)
    expect(expiresSoon("2026-12-17", "2026-11-16")).toBe(false)
    expect(expiresSoon("2026-11-15", "2026-11-16")).toBe(false)
  })
})

describe("validatePoolFields", () => {
  it("requires a label for extra pools only", () => {
    expect(validatePoolFields("extra", { label: " ", dayCount: 1 })).toBe("Extra dagar behöver en etikett.")
    expect(validatePoolFields("extra", { label: null, dayCount: 1 })).not.toBeNull()
    expect(validatePoolFields("stored", { label: null, dayCount: 1 })).toBeNull()
  })
  it("rejects too long labels and too few days", () => {
    expect(validatePoolFields("extra", { label: "x".repeat(61), dayCount: 1 })).toMatch(/högst 60/)
    expect(validatePoolFields("stored", { label: null, dayCount: 0 })).not.toBeNull()
  })
})

describe("draft helpers", () => {
  it("validates only pools that are kept", () => {
    const draft = initialPoolsDraft([stored, { ...extra, label: "" }])
    expect(validatePoolsDraft(draft)).toMatch(/Extra dagar behöver en etikett/)
    expect(validatePoolsDraft({ ...draft, deletedIds: ["e1"] })).toBeNull()
  })
  it("builds updates without deleted pools and trims labels", () => {
    const draft = initialPoolsDraft([stored, { ...extra, label: "  Övertid " }])
    draft.deletedIds = ["s1"]
    expect(buildPoolUpdates(draft)).toEqual([{ id: "e1", dayCount: 2, label: "Övertid", expiryDate: "2026-12-01" }])
  })
  it("restores blocked pools from the original list", () => {
    const draft = { ...initialPoolsDraft([stored, extra]), deletedIds: ["s1"] }
    draft.pools = draft.pools.filter((p) => p.id !== "s1")
    const next = restoreBlockedPools(draft, [stored, extra], [{ poolId: "s1", label: "Sparade dagar 2025", dates: ["2026-05-04"] }])
    expect(next.deletedIds).toEqual([])
    expect(next.pools.map((p) => p.id)).toEqual(["e1", "s1"])
  })
})
