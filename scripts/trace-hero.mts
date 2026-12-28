// Measures the hero's background picture and writes the numbers HeroBackdrop draws it from.
// The page doesn't load the picture itself. Run again if the picture changes:
//
//     node scripts/trace-hero.mts
//
// The picture is a smooth field of colour under a woven grain, and each is measured alone:
// - The field becomes a small grid of colours, blended with a cubic B-spline. Its edges
//   are too steep for the linear blend trace-backdrop.mts uses.
// - The grain becomes the filter that turns white noise into the same weave, and a table
//   of how strong and how lopsided it is on each tone, from black to white.

import { writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const COLUMNS = 64
const ROWS = 36
// Smooths the grain away and leaves the field, in the picture's pixels.
const FIELD_BLUR = 6
const TONES = 17
// The weave's filter is this many pixels square. Pixels further apart don't affect each other.
const WEAVE = 13
const BLOCK = 32

type Matrix = Float64Array[]

const source = fileURLToPath(new URL("../public/img/hero/bg.png", import.meta.url))
const { width, height } = await sharp(source).metadata()
const picture = await sharp(source).removeAlpha().raw().toBuffer()
const smooth = await sharp(source).removeAlpha().blur(FIELD_BLUR).raw().toBuffer()
const luma = (i: number) => 0.2126 * smooth[i] + 0.7152 * smooth[i + 1] + 0.0722 * smooth[i + 2]

// ---------------------------------------------------------------- the field

const transpose = (m: Matrix): Matrix => Array.from(m[0], (_, x) => Float64Array.from(m, (row) => row[x]))

function multiply(a: Matrix, b: Matrix): Matrix {
    return a.map((row) => {
        const out = new Float64Array(b[0].length)
        row.forEach((weight, k) => {
            if (weight) for (let x = 0; x < out.length; x++) out[x] += weight * b[k][x]
        })
        return out
    })
}

// How much each of `count` control colours weighs at each of `length` pixels. The end ones
// repeat past the edges, as the texture they become does.
function splineWeights(length: number, count: number): Matrix {
    return Array.from({ length }, (_, i) => {
        const at = ((i + 0.5) / length) * (count - 1)
        const knot = Math.min(Math.floor(at), count - 2)
        const f = at - knot
        const row = new Float64Array(count)
        const weights = [(1 - f) ** 3, 3 * f ** 3 - 6 * f ** 2 + 4, -3 * f ** 3 + 3 * f ** 2 + 3 * f + 1, f ** 3]
        weights.forEach((weight, j) => (row[Math.min(count - 1, Math.max(0, knot - 1 + j))] += weight / 6))
        return row
    })
}

// (BᵀB)⁻¹Bᵀ by Gauss-Jordan: turns pixels into the least-squares control values.
function fitter(weights: Matrix): Matrix {
    const across = transpose(weights)
    const size = across.length
    const square = multiply(across, weights)
    const inverse: Matrix = square.map((_, i) => Float64Array.from({ length: size }, (_, j) => (i === j ? 1 : 0)))
    for (let i = 0; i < size; i++) {
        const pivot = square[i][i]
        for (let j = 0; j < size; j++) {
            square[i][j] /= pivot
            inverse[i][j] /= pivot
        }
        for (let row = 0; row < size; row++) {
            const factor = square[row][i]
            if (row === i || !factor) continue
            for (let j = 0; j < size; j++) {
                square[row][j] -= factor * square[i][j]
                inverse[row][j] -= factor * inverse[i][j]
            }
        }
    }
    return multiply(inverse, across)
}

const small = { width: Math.round(width / 4), height: Math.round(height / 4) }
const field = await sharp(smooth, { raw: { width, height, channels: 3 } }).resize(small.width, small.height, { fit: "fill" }).raw().toBuffer()
const [acrossWeights, downWeights] = [splineWeights(small.width, COLUMNS), splineWeights(small.height, ROWS)]
const [fitAcross, fitDown] = [transpose(fitter(acrossWeights)), fitter(downWeights)]

let [squared, worst] = [0, 0]
const grid = [0, 1, 2].map((channel) => {
    const plane = Array.from({ length: small.height }, (_, y) => Float64Array.from({ length: small.width }, (_, x) => field[(y * small.width + x) * 3 + channel]))
    const control = multiply(multiply(fitDown, plane), fitAcross).map((row) => row.map((value) => Math.min(255, Math.max(0, Math.round(value)))))
    multiply(multiply(downWeights, control), transpose(acrossWeights)).forEach((row, y) =>
        row.forEach((value, x) => {
            squared += (value - plane[y][x]) ** 2
            worst = Math.max(worst, Math.abs(value - plane[y][x]))
        }),
    )
    return control
})

// ---------------------------------------------------------------- the grain

const grain = new Float32Array(width * height)
const sums = Array.from({ length: TONES }, () => ({ count: 0, rgb: [0, 0, 0], second: 0, third: 0 }))
for (let i = 0; i < grain.length; i++) {
    const strays = [0, 1, 2].map((channel) => picture[i * 3 + channel] - smooth[i * 3 + channel])
    grain[i] = (strays[0] + strays[1] + strays[2]) / 3
    const tone = sums[Math.round((luma(i * 3) / 255) * (TONES - 1))]
    tone.count++
    strays.forEach((stray, channel) => (tone.rgb[channel] += stray * stray))
    tone.second += grain[i] ** 2
    tone.third += grain[i] ** 3
}
const tones = sums.map(({ count, rgb, second, third }) => {
    const n = Math.max(count, 1)
    // n + k(n² − 1) has a skewness of about 6k, for small k.
    const lopsided = third / n / Math.max(second / n, 1e-6) ** 1.5 / 6
    return [...rgb.map((sum) => +Math.sqrt(sum / n).toFixed(2)), +lopsided.toFixed(3)]
})
// The very ends of the scale may hold no pixels at all.
for (let i = TONES - 2; i >= 0; i--) if (!sums[i].count) tones[i] = tones[i + 1]
for (let i = 1; i < TONES; i++) if (!sums[i].count) tones[i] = tones[i - 1]

// The weave's average power at each frequency, over blocks from all over the picture. The
// filter with the square root of that power gives white noise the same weave.
const hann = Array.from({ length: BLOCK }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / BLOCK))
const turn = (k: number) => [Math.cos((2 * Math.PI * k) / BLOCK), Math.sin((2 * Math.PI * k) / BLOCK)]
const turns = Array.from({ length: BLOCK }, (_, k) => turn(k))
const power = new Float64Array(BLOCK * BLOCK)
for (let top = 16; top + BLOCK < height - 16; top += 96) {
    for (let left = 16; left + BLOCK < width - 16; left += 96) {
        const block = Float64Array.from({ length: BLOCK * BLOCK }, (_, i) => grain[(top + Math.floor(i / BLOCK)) * width + left + (i % BLOCK)] * hann[i % BLOCK] * hann[Math.floor(i / BLOCK)])
        const total = block.reduce((sum, value) => sum + value * value, 0) || 1
        const real = new Float64Array(BLOCK * BLOCK)
        const imaginary = new Float64Array(BLOCK * BLOCK)
        for (let y = 0; y < BLOCK; y++)
            for (let u = 0; u < BLOCK; u++)
                for (let x = 0; x < BLOCK; x++) {
                    const [cos, sin] = turns[(u * x) % BLOCK]
                    real[y * BLOCK + u] += block[y * BLOCK + x] * cos
                    imaginary[y * BLOCK + u] -= block[y * BLOCK + x] * sin
                }
        for (let v = 0; v < BLOCK; v++)
            for (let u = 0; u < BLOCK; u++) {
                let [a, b] = [0, 0]
                for (let y = 0; y < BLOCK; y++) {
                    const [cos, sin] = turns[(v * y) % BLOCK]
                    a += real[y * BLOCK + u] * cos + imaginary[y * BLOCK + u] * sin
                    b += imaginary[y * BLOCK + u] * cos - real[y * BLOCK + u] * sin
                }
                power[v * BLOCK + u] += (a * a + b * b) / total
            }
    }
}
const reach = (WEAVE - 1) / 2
const weave = Array.from({ length: WEAVE * WEAVE }, (_, i) => {
    const [dx, dy] = [(i % WEAVE) - reach, Math.floor(i / WEAVE) - reach]
    let sum = 0
    for (let v = 0; v < BLOCK; v++)
        for (let u = 0; u < BLOCK; u++) sum += Math.sqrt(power[v * BLOCK + u]) * turns[(((u * dx + v * dy) % BLOCK) + BLOCK) % BLOCK][0]
    return sum
})
const energy = Math.sqrt(weave.reduce((sum, value) => sum + value * value, 0))
// It's the same read backwards, so the first half and the middle are enough.
const half = weave.slice(0, (weave.length + 1) / 2).map((value) => +(value / energy).toFixed(4))

// ---------------------------------------------------------------- the file

const hex = (value: number) => value.toString(16).padStart(2, "0")
const columns = Array.from({ length: COLUMNS }, (_, x) => Array.from({ length: ROWS }, (_, y) => grid.map((channel) => hex(channel[y][x])).join("")).join(""))
const lines = Array.from({ length: Math.ceil(half.length / WEAVE) }, (_, y) => `    ${half.slice(y * WEAVE, (y + 1) * WEAVE).join(", ")},`)

writeFileSync(
    fileURLToPath(new URL("../components/Application/Website/home/backdrop/heroPicture.ts", import.meta.url)),
    `// Generated by scripts/trace-hero.mts: don't edit by hand.

// The picture's own size: the grain is drawn at this scale.
export const PICTURE = { width: ${width}, height: ${height} }

// The control colours of a cubic B-spline, spread from edge to edge. Each string is one
// column, left to right, and holds its colours from top to bottom, six hex digits each.
export const COLOURS = [
${columns.map((column) => `    "${column}",`).join("\n")}
]

// The ${WEAVE}×${WEAVE} filter that weaves the grain out of white noise, row by row, up to and
// including its middle. The rest is the same values in reverse.
export const WEAVE = [
${lines.join("\n")}
]

// The grain on ${TONES} tones, black to white: how far it strays in red, green and blue (levels
// of 255, one standard deviation), then how much further it strays up than down.
export const TONES = [
${tones.map((tone) => `    [${tone.join(", ")}],`).join("\n")}
]
`,
)

console.log(`${COLUMNS}×${ROWS} colours, error ${Math.sqrt(squared / (3 * small.width * small.height)).toFixed(2)} levels RMS, ${worst.toFixed(1)} at worst (of 255)`)
