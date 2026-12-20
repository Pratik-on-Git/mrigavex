// Traces the Vision section's background into the colours VisionBackdrop draws. The page
// uses no image file: to retrace, export the section's picture from the Figma (2×), then:
//
//     node scripts/trace-backdrop.mts path/to/export.png
//
// The picture is one smooth gradient in both directions, so a small grid of colours,
// blended linearly both ways, describes it to within a level or two out of 255.
//
// The design's 50px backdrop blur ("Rectangle 30") is applied here, so the page doesn't
// have to blur the whole section on every frame.

import { writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const FRAME = { width: 1340, height: 1061 }
const BLUR = 50
const COLUMNS = 48
const ROWS = 40

const source = process.argv[2]
if (!source) {
    console.error("Usage: node scripts/trace-backdrop.mts path/to/export.png")
    process.exit(1)
}

// A Gaussian blur of one line, reflecting at the ends like the browser's backdrop blur.
function blurLine(line: Float64Array) {
    const reach = BLUR * 3
    const kernel = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * BLUR ** 2)))
    const total = kernel.reduce((sum, weight) => sum + weight, 0)
    return line.map((_, position) => {
        let sum = 0
        for (let i = 0; i < kernel.length; i++) {
            let at = position + i - reach
            if (at < 0) at = -at - 1
            if (at >= line.length) at = 2 * line.length - 1 - at
            sum += line[at] * kernel[i]
        }
        return sum / total
    })
}

// The `count` evenly spaced values whose linear interpolation is closest to the line,
// by least squares. Plain sampling would cut every curve short, doubling the error.
function fitLine(line: Float64Array, count: number) {
    const diagonal = new Float64Array(count)
    const beside = new Float64Array(count)
    const values = new Float64Array(count)
    line.forEach((value, i) => {
        const at = ((i + 0.5) / line.length) * (count - 1)
        const knot = Math.min(Math.floor(at), count - 2)
        const right = at - knot
        const left = 1 - right
        diagonal[knot] += left * left
        diagonal[knot + 1] += right * right
        beside[knot] += left * right
        values[knot] += left * value
        values[knot + 1] += right * value
    })
    // The system is tridiagonal, so one sweep each way solves it.
    for (let i = 1; i < count; i++) {
        const factor = beside[i - 1] / diagonal[i - 1]
        diagonal[i] -= factor * beside[i - 1]
        values[i] -= factor * values[i - 1]
    }
    for (let i = count - 1; i >= 0; i--) {
        values[i] = (values[i] - (i < count - 1 ? beside[i] * values[i + 1] : 0)) / diagonal[i]
    }
    return values
}

// Applies `work` to every row, then to every column, of a width × height plane.
function bothWays(plane: Float64Array, width: number, height: number, work: (line: Float64Array, horizontal: boolean) => Float64Array) {
    const rows = Array.from({ length: height }, (_, y) => work(plane.slice(y * width, (y + 1) * width), true))
    return rows[0].reduce<Float64Array[]>((columns, _, x) => [...columns, work(Float64Array.from(rows, (row) => row[x]), false)], [])
}

const { data } = await sharp(source).resize(FRAME.width, FRAME.height, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true })

// grid[channel][column][row]
let [squared, worst] = [0, 0]
const grid = [0, 1, 2].map((channel) => {
    const plane = Float64Array.from({ length: FRAME.width * FRAME.height }, (_, i) => data[i * 3 + channel])
    const blurred = bothWays(plane, FRAME.width, FRAME.height, blurLine)
    const flat = Float64Array.from({ length: plane.length }, (_, i) => blurred[i % FRAME.width][Math.floor(i / FRAME.width)])
    const fitted = bothWays(flat, FRAME.width, FRAME.height, (line, horizontal) => fitLine(line, horizontal ? COLUMNS : ROWS))
    const colours = fitted.map((column) => column.map((value) => Math.min(255, Math.max(0, Math.round(value)))))

    for (let y = 0; y < FRAME.height; y++) {
        const v = ((y + 0.5) / FRAME.height) * (ROWS - 1)
        const row = Math.floor(v)
        for (let x = 0; x < FRAME.width; x++) {
            const u = ((x + 0.5) / FRAME.width) * (COLUMNS - 1)
            const column = Math.floor(u)
            const along = (c: Float64Array) => c[row] + (c[row + 1] - c[row]) * (v - row)
            const left = along(colours[column])
            const error = left + (along(colours[column + 1]) - left) * (u - column) - blurred[x][y]
            squared += error * error
            worst = Math.max(worst, Math.abs(error))
        }
    }
    return colours
})

const hex = (value: number) => value.toString(16).padStart(2, "0")
const columns = Array.from({ length: COLUMNS }, (_, column) =>
    Array.from({ length: ROWS }, (_, row) => grid.map((channel) => hex(channel[column][row])).join("")).join(""),
)
writeFileSync(
    fileURLToPath(new URL("../components/Application/Website/home/backdrop/colours.ts", import.meta.url)),
    `// Generated by scripts/trace-backdrop.mts: don't edit by hand.
//
// The Vision background as a grid of colours. Each string is one column, left to right,
// and holds its colours from top to bottom, six hex digits each.
export const COLOURS = [
${columns.map((column) => `    "${column}",`).join("\n")}
]
`,
)

const average = Math.sqrt(squared / (3 * FRAME.width * FRAME.height))
console.log(`${COLUMNS}×${ROWS} colours, error ${average.toFixed(2)} levels RMS, ${worst.toFixed(1)} at worst (of 255)`)
