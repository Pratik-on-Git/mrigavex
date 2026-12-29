// Draws a graphic's shapes at the canvas's resolution and finds the particles in it. On a
// phone this takes 50ms or more, so it happens in a worker (raster.worker.ts) wherever the
// browser can draw in one. No DOM in here, for that reason.

export type RasterJob = {
    // The canvas, in device pixels.
    width: number
    height: number
    // Device pixels per unit of the graphic.
    scale: number
    scaleY: number
    columns: number
    rows: number
    // A particle's size, in units.
    particle: number
    tiles: string
    core: string | null
}

export type Raster = {
    // Two bytes per pixel: how much of it the shapes cover, then the core.
    coverage: Uint8Array<ArrayBuffer>
    // Left, top, width and height in device pixels, then two random numbers, for each one.
    particles: Float32Array<ArrayBuffer>
}

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export function rasterise(canvas: HTMLCanvasElement | OffscreenCanvas, { width, height, scale, scaleY, columns, rows, particle, tiles, core }: RasterJob): Raster {
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d", { alpha: false, willReadFrequently: true }) as Context | null
    if (!context) throw new Error("No 2D canvas")

    // Coverage rather than colour, so that particles can blend from light to white
    // over the dark background as the raster did: red is them, green the core.
    context.setTransform(scale, 0, 0, scaleY, 0, 0)
    context.fillStyle = "#FF0000"
    context.fill(new Path2D(tiles))
    if (core) {
        context.globalCompositeOperation = "lighter"
        context.fillStyle = "#00FF00"
        context.fill(new Path2D(core))
    }
    const { data } = context.getImageData(0, 0, width, height)
    const coverage = new Uint8Array(width * height * 2)
    for (let pixel = 0; pixel < width * height; pixel++) {
        coverage[pixel * 2] = data[pixel * 4]
        coverage[pixel * 2 + 1] = data[pixel * 4 + 1]
    }

    // Particle edges are rounded from the same grid on both sides, so at any scale neighbours
    // meet with no gap or overlap. Empty cells would only cost an instance, so they don't
    // become particles.
    const particles = new Float32Array(columns * rows * 6)
    let cursor = 0
    for (let row = 0; row < rows; row++) {
        const top = Math.round(row * particle * scaleY)
        const bottom = Math.min(height, Math.round((row + 1) * particle * scaleY))
        for (let column = 0; column < columns; column++) {
            const left = Math.round(column * particle * scale)
            const right = Math.min(width, Math.round((column + 1) * particle * scale))
            let hasCoverage = false
            for (let y = top; y < bottom && !hasCoverage; y++) {
                for (let x = left; x < right; x++) {
                    if (coverage[(y * width + x) * 2]) {
                        hasCoverage = true
                        break
                    }
                }
            }
            if (!hasCoverage) continue
            particles[cursor++] = left
            particles[cursor++] = top
            particles[cursor++] = right - left
            particles[cursor++] = bottom - top
            particles[cursor++] = Math.random()
            particles[cursor++] = Math.random()
        }
    }
    return { coverage, particles: particles.slice(0, cursor) }
}

export const rasteriseHere = (job: RasterJob) => rasterise(document.createElement("canvas"), job)

// In a worker, or here if the browser can't.
export async function rasteriseAway(job: RasterJob): Promise<Raster> {
    if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined") return rasteriseHere(job)
    let worker: Worker | undefined
    try {
        return await new Promise<Raster>((resolve, reject) => {
            worker = new Worker(new URL("./raster.worker.ts", import.meta.url), { type: "module" })
            worker.onmessage = ({ data }: MessageEvent<Raster | null>) => (data ? resolve(data) : reject(new Error("The worker couldn't draw")))
            worker.onerror = reject
            worker.postMessage(job)
        })
    } catch {
        return rasteriseHere(job)
    } finally {
        worker?.terminate()
    }
}
