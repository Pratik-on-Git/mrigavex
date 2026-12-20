// Draws every icon of the site from the logo. Run it again if the logo or its colours change:
//
//     node scripts/make-icons.mts
//
// app/icon.svg is what modern browsers show in the tab, favicon.ico is for search engines and
// older browsers, apple-icon.png is for iPhone home screens, and app/manifest.ts lists the rest.

import { writeFileSync } from "node:fs"
import sharp from "sharp"
import { LOGO_PATH } from "../lib/logo.ts"

const BACKGROUND = "#00010d" // mx-ink
const MARK = "#959bff" // mx-logo

// On a 32-unit square. `width` is how much of it the 64×25 mark takes up.
function icon({ width, radius = 0 }: { width: number; radius?: number }) {
    const scale = (32 * width) / 64
    const x = (32 - 64 * scale) / 2
    const y = (32 - 25 * scale) / 2
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="${BACKGROUND}"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})" d="${LOGO_PATH}" fill="${MARK}"/></svg>`
}

const png = (svg: string, size: number) => sharp(Buffer.from(svg), { density: (72 * size) / 32 }).resize(size, size).png().toBuffer()

// An .ico file is a small index followed by ordinary PNGs.
function ico(images: { size: number; data: Buffer }[]) {
    const header = Buffer.alloc(6 + 16 * images.length)
    header.writeUInt16LE(1, 2)
    header.writeUInt16LE(images.length, 4)
    let offset = header.length
    images.forEach(({ size, data }, index) => {
        const entry = 6 + 16 * index
        header.writeUInt8(size, entry)
        header.writeUInt8(size, entry + 1)
        header.writeUInt16LE(1, entry + 4)
        header.writeUInt16LE(32, entry + 6)
        header.writeUInt32LE(data.length, entry + 8)
        header.writeUInt32LE(offset, entry + 12)
        offset += data.length
    })
    return Buffer.concat([header, ...images.map((image) => image.data)])
}

const save = (path: string, data: string | Buffer) => writeFileSync(new URL(`../${path}`, import.meta.url), data)

// Almost edge to edge in a browser tab, where it's 16px wide.
const tab = icon({ width: 0.88, radius: 6 })
// Phones round the corners themselves, and Android can crop to a circle (the "maskable" one).
const square = icon({ width: 0.7 })
const maskable = icon({ width: 0.58 })

save("app/icon.svg", tab)
save("app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tab, size) })))))
save("app/apple-icon.png", await png(square, 180))
save("public/img/icons/icon-192.png", await png(tab, 192))
save("public/img/icons/icon-512.png", await png(tab, 512))
save("public/img/icons/icon-maskable-512.png", await png(maskable, 512))
