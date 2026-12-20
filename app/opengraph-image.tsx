import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { cacheLife } from "next/cache"
import { ImageResponse } from "next/og"
import sharp from "sharp"
import { HOME_CONTENT } from "@/lib/content/home"
import { LOGO_PATH } from "@/lib/logo"
import { SITE } from "@/lib/site"

const { hero } = HOME_CONTENT

export const alt = `${SITE.name}: ${hero.title.join(" ")}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/jpeg"

const art = async (src: string, width: number) => {
    const file = await sharp(await readFile(join(process.cwd(), "public", src))).resize({ width }).png().toBuffer()
    return `data:image/png;base64,${file.toString("base64")}`
}

// The card people see when a link to the site is shared: the hero, from the same copy and
// artwork as the page. Every page uses it. Cached, so it's drawn once, during the build; a
// response can't be cached, so this returns the file as text.
async function drawCard() {
    "use cache"
    cacheLife("max")

    const [font, background, horse] = await Promise.all([
        readFile(join(process.cwd(), "assets/fonts/Geist-Medium.ttf")),
        art(hero.background.src, 1200),
        art(hero.object.src, 720),
    ])

    const card = new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: "#00021c", color: "#f7f7f7", fontFamily: "Geist" }}>
                {/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
                <img src={background} width={1480} height={828} style={{ position: "absolute", left: -140, top: -110 }} />
                <img src={horse} width={720} height={736} style={{ position: "absolute", right: 0, top: -14 }} />
                {/* eslint-enable @next/next/no-img-element, jsx-a11y/alt-text */}
                <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, backgroundImage: "linear-gradient(0deg, #00021c 4%, rgba(0,2,28,0) 55%)" }} />
                <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, backgroundImage: "linear-gradient(90deg, rgba(0,2,28,0.92) 20%, rgba(0,2,28,0) 68%)" }} />

                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: "100%", height: "100%" }}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                        <svg width={102} height={40} viewBox="0 0 64 25">
                            <path d={LOGO_PATH} fill="#959bff" />
                        </svg>
                        <span style={{ marginLeft: 24, fontSize: 28, letterSpacing: "0.3em" }}>{SITE.name}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1.02, letterSpacing: "-0.025em" }}>
                        {hero.title.map((line, index) => (
                            <span
                                key={line}
                                style={
                                    index === hero.title.length - 1
                                        ? { paddingBottom: 12, backgroundImage: "linear-gradient(90deg, #73c2ff, #7c82ff)", backgroundClip: "text", color: "transparent" }
                                        : undefined
                                }
                            >
                                {line}
                            </span>
                        ))}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", fontSize: 27, lineHeight: 1.4, color: "#e2e8eb" }}>
                        {hero.focus.map((line) => (
                            <span key={line}>{line}</span>
                        ))}
                    </div>
                </div>
            </div>
        ),
        { ...size, fonts: [{ name: "Geist", data: font, weight: 500, style: "normal" }] }
    )

    // ImageResponse only makes PNGs, and this one would be over 1 MB. WhatsApp skips previews
    // above a few hundred KB.
    const jpeg = await sharp(await card.arrayBuffer()).jpeg({ quality: 86, chromaSubsampling: "4:4:4" }).toBuffer()
    return jpeg.toString("base64")
}

export default async function OpenGraphImage() {
    return new Response(Buffer.from(await drawCard(), "base64"), { headers: { "Content-Type": contentType } })
}
