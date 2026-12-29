import { gsap } from "gsap"
import { toRgb } from "./grid"

// What the Vision and hero backdrops share: compiling a shader that fills the canvas, and
// running it on screen with a light that follows the pointer.

// How quickly the light follows the pointer, and fades in and out with it (per second).
const POINTER_SPEED = 3.5

const VERTEX = `#version 300 es
void main() {
    // One triangle that covers the canvas.
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`

export function openCanvas(canvas: HTMLCanvasElement) {
    return canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" })
}

// Starts compiling. Asking how it went makes the page wait until it's done.
export function startProgram(gl: WebGL2RenderingContext, fragment: string) {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(type)
        if (!shader) continue
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    return program
}

export const isLinked = (gl: WebGL2RenderingContext, program: WebGLProgram): boolean => gl.getProgramParameter(program, gl.LINK_STATUS)

// Calls back once the browser has compiled the programs in the background, so that the page
// stays responsive meanwhile. Browsers that can't tell are given the next frame. Returns a
// function that cancels it.
export function whenCompiled(gl: WebGL2RenderingContext, programs: WebGLProgram[], callback: () => void) {
    const parallel = gl.getExtension("KHR_parallel_shader_compile")
    const check = () => {
        if (parallel && !gl.isContextLost() && !programs.every((program) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) return
        gsap.ticker.remove(check)
        callback()
    }
    gsap.ticker.add(check)
    return () => gsap.ticker.remove(check)
}

// The same as a promise. Checks the signal too, because the page can go away meanwhile.
export async function compiled(gl: WebGL2RenderingContext, program: WebGLProgram, signal: AbortSignal) {
    await new Promise<void>((resolve) => {
        const cancel = whenCompiled(gl, [program], resolve)
        signal.addEventListener("abort", () => {
            cancel()
            resolve()
        }, { once: true })
    })
    return !signal.aborted && isLinked(gl, program)
}

// Browsers limit how many contexts can be open, and free them late on their own.
export const closeCanvas = (gl: WebGL2RenderingContext) => gl.getExtension("WEBGL_lose_context")?.loseContext()

// Binds a grid of colours as a texture: one texel each, row by row.
export function bindColours(gl: WebGL2RenderingContext, colours: string[][]) {
    const columns = colours.length
    const pixels = new Uint8Array(columns * colours[0].length * 4)
    colours.forEach((column, x) => column.forEach((colour, y) => pixels.set([...toRgb(colour), 255], (y * columns + x) * 4)))
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, columns, colours[0].length, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}

export type Frame = {
    // Seconds spent on screen so far.
    seconds: number
    // Where the light leans, in CSS pixels from the canvas's corner, and how strongly (0 to 1).
    lean: { x: number; y: number; weight: number }
}

type Stage = {
    gl: WebGL2RenderingContext
    canvas: HTMLCanvasElement
    // The pointer is followed over this.
    section: HTMLElement
    // Sizes the canvas's pixels for its size on the page.
    resize: (width: number, height: number) => void
    draw: (frame: Frame) => void
    onFirstFrame: () => void
    onContextLost: () => void
    // Draws the first frame only, and again when the size changes.
    still?: boolean
}

// Draws while the canvas is on screen. Returns a function that stops it for good.
export function runStage({ gl, canvas, section, resize, draw, onFirstFrame, onContextLost, still = false }: Stage) {
    let previous = 0
    let drawn = false
    const lean = { x: 0, y: 0, weight: 0 }
    const target = { x: 0, y: 0, weight: 0 }
    const frame: Frame = { seconds: 0, lean }

    const tick = () => {
        const now = performance.now()
        // Time off screen or in a background tab doesn't count, so the motion carries on
        // from where it stopped instead of jumping.
        const elapsed = Math.min(Math.max(now - previous, 0), 100) / 1000
        frame.seconds += elapsed
        previous = now
        const step = 1 - Math.exp(-elapsed * POINTER_SPEED)
        lean.x += (target.x - lean.x) * step
        lean.y += (target.y - lean.y) * step
        lean.weight += (target.weight - lean.weight) * step
        draw(frame)
    }

    const sizes = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect
        if (!width || !height) return
        resize(width, height)
        // Resizing clears a canvas, so it's redrawn before the browser paints.
        draw(frame)
        if (drawn) return
        drawn = true
        onFirstFrame()
    })

    const visible = new IntersectionObserver(([entry]) => {
        gsap.ticker.remove(tick)
        if (!entry.isIntersecting) return
        previous = performance.now()
        gsap.ticker.add(tick)
    })

    // Touch has no hover, and following a finger would fight the scroll.
    const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return
        const box = canvas.getBoundingClientRect()
        target.x = event.clientX - box.left
        target.y = event.clientY - box.top
        target.weight = 1
        // Coming in fresh, the light gathers at the pointer instead of sliding to it.
        if (lean.weight < 0.02) Object.assign(lean, { x: target.x, y: target.y })
    }
    const onPointerLeave = () => {
        target.weight = 0
    }

    const stop = () => {
        gsap.ticker.remove(tick)
        sizes.disconnect()
        visible.disconnect()
        section.removeEventListener("pointermove", onPointerMove)
        section.removeEventListener("pointerleave", onPointerLeave)
        canvas.removeEventListener("webglcontextlost", lost)
    }
    const lost = () => {
        stop()
        onContextLost()
    }

    sizes.observe(canvas)
    canvas.addEventListener("webglcontextlost", lost)
    if (!still) {
        visible.observe(canvas)
        section.addEventListener("pointermove", onPointerMove, { passive: true })
        section.addEventListener("pointerleave", onPointerLeave)
    }

    return () => {
        stop()
        closeCanvas(gl)
    }
}
