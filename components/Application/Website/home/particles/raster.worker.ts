import { rasterise, type RasterJob } from "./raster"

// Answers null if this browser can't draw in a worker, so that the page does it instead.
self.onmessage = ({ data }: MessageEvent<RasterJob>) => {
    try {
        const raster = rasterise(new OffscreenCanvas(1, 1), data)
        self.postMessage(raster, { transfer: [raster.coverage.buffer, raster.particles.buffer] })
    } catch {
        self.postMessage(null)
    }
}
