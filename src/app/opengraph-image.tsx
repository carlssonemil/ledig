import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import path from "node:path"

export const alt = "Ledig. Se hela årets ledighet på en gång."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const COLORS = { background: "#2A2611", text: "#FFFFFF", palm: "#F0C63C" }

const svg = (markup: string) => `data:image/svg+xml;base64,${Buffer.from(markup).toString("base64")}`

/** The picture shown when someone shares a link: the landing page's banner in the dark theme. The palm never runs behind the text. */
export default async function Image() {
  const [icon, inter] = await Promise.all([
    readFile(path.join(process.cwd(), "src/app/icon.svg"), "utf8"),
    readFile(path.join(process.cwd(), "src/assets/inter-600.woff")),
  ])
  const palm = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${COLORS.palm}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${icon.match(/<path[^>]*>/g)?.join("")}</svg>`
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", position: "relative", overflow: "hidden", background: COLORS.background, color: COLORS.text, fontFamily: "Inter" }}>
        <img src={svg(palm)} width={720} height={720} alt="" style={{ position: "absolute", left: 735, top: 20 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 48, letterSpacing: -2.4 }}>
          <img src={svg(icon)} width={72} height={72} alt="" />
          Ledig
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 118, lineHeight: 1.03, letterSpacing: -6.5 }}>
          {["Se hela", "årets ledighet", "på en gång."].map((line) => <div key={line}>{line}</div>)}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Inter", weight: 600, data: inter }] },
  )
}
