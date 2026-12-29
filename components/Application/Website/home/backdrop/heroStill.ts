import { COLOURS } from "./heroPicture"
import { toColumns, toRgb } from "./grid"

// The still picture is only seen until the canvas is ready, and is part of the page's HTML,
// so it gets by with fewer colours.
const STILL = { columns: 40, rows: 24 }

// The spline's values at `count` evenly spaced points, from edge to edge.
function sample(line: number[][], count: number) {
    return Array.from({ length: count }, (_, i) => {
        const at = (i / (count - 1)) * (line.length - 1)
        const knot = Math.min(Math.floor(at), line.length - 2)
        const f = at - knot
        const weights = [(1 - f) ** 3, 3 * f ** 3 - 6 * f ** 2 + 4, -3 * f ** 3 + 3 * f ** 2 + 3 * f + 1, f ** 3]
        return [0, 1, 2].map((channel) => weights.reduce((sum, weight, j) => sum + (weight / 6) * line[Math.min(line.length - 1, Math.max(0, knot - 1 + j))][channel], 0))
    })
}

const ROWS_FIRST = toColumns(COLOURS).map((column) => sample(column.map(toRgb), STILL.rows))
const ACROSS = Array.from({ length: STILL.rows }, (_, y) => sample(ROWS_FIRST.map((column) => column[y]), STILL.columns))

// The hero's picture for GradientStill. Worked out while the page is built.
export const HERO_STILL = Array.from({ length: STILL.columns }, (_, x) =>
    ACROSS.map((row) => `#${row[x].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`),
)
