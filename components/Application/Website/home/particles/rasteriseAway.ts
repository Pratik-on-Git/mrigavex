import { rasterise, type Raster, type RasterJob } from "./raster"

// Apart from raster.ts because the worker imports that: if it also started the worker, the two
// would import each other, and the build never finishes.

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
