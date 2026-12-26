import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import path from "node:path"

export const alt = "Ledig. Se hela årets ledighet på en gång."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

/** The picture shown when someone shares a link. Colours are the light theme's banner. */
export default async function Image() {
  const icon = await readFile(path.join(process.cwd(), "src/app/icon.svg"), "base64")
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#FFE07A", color: "#3B3000" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 60, letterSpacing: -3 }}>
          <img src={`data:image/svg+xml;base64,${icon}`} width={96} height={96} alt="" />
          Ledig
        </div>
        <div style={{ display: "flex", fontSize: 104, lineHeight: 1.05, letterSpacing: -5, maxWidth: 1040 }}>Se hela årets ledighet på en gång.</div>
      </div>
    ),
    size,
  )
}
