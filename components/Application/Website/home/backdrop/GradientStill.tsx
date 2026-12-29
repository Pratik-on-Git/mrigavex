import "server-only"
import { crc32, deflateSync } from "node:zlib"
import { toRgb } from "./grid"

// A PNG chunk: its length, name, data and checksum.
function chunk(name: string, data: Buffer) {
    const body = Buffer.concat([Buffer.from(name, "latin1"), data])
    const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)]
    length.writeUInt32BE(data.length)
    checksum.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, checksum])
}

// One pixel per colour.
function toPng(columns: string[][]) {
    const [width, height] = [columns.length, columns[0].length]
    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header.set([8, 2], 8) // 8 bits a channel, RGB
    // Every row starts with a byte that says how it's filtered: 0 is not at all.
    const rows = Array.from({ length: height }, (_, y) => [0, ...columns.flatMap((column) => toRgb(column[y]))])
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    return Buffer.concat([signature, chunk("IHDR", header), chunk("IDAT", deflateSync(Buffer.from(rows.flat()), { level: 9 })), chunk("IEND", Buffer.alloc(0))])
}

// A grid of colours (columns of "#rrggbb", spread evenly from edge to edge) as a gradient that
// runs both ways: a picture of one pixel per colour, inside the page's HTML, which the browser
// blends as it stretches it over the box. It used to be an SVG gradient, but that took about
// 3,000 elements for the page's two backgrounds, which held up a phone's first paint by most
// of a second. A pixel's colour is at its middle, so the picture is made larger until the
// middles of the outer pixels lie on the box's edges.
export default function GradientStill({ columns }: { columns: string[][] }) {
    const across = (count: number) => `${((count / (count - 1)) * 100).toFixed(4)}%`
    return (
        <div
            className="absolute inset-0 bg-center bg-no-repeat"
            style={{
                backgroundImage: `url(data:image/png;base64,${toPng(columns).toString("base64")})`,
                backgroundSize: `${across(columns.length)} ${across(columns[0].length)}`,
            }}
        />
    )
}
