// Draws the Vision backdrop's grid of colours in WebGL2 and drifts it slowly. The
// canvas starts as exactly the picture VisionBackdrop draws in SVG, and wanders a little around it.

// The canvas is drawn at half size and stretched by the browser. The picture has no
// detail to lose, and it makes a frame a quarter of the work, or less on dense screens.
const SCALE = 0.5
// The motion is far slower than a pixel a frame, so 30 frames a second look the same as 60.
const FRAME_MS = 30
// How long the drift takes to build up from the still picture.
const EASE_IN_SECONDS = 4

const VERTEX = `#version 300 es
void main() {
    // One triangle that covers the canvas.
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D grid;
uniform vec2 size;
uniform float time;
uniform float strength;
out vec4 colour;

const float TAU = 6.2831853;
float wave(float cycles) { return sin(TAU * cycles); }

void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;

    // Three slow movements, as fractions of the section. Their periods share no common
    // beat, so the loop never visibly repeats.
    vec2 drift = vec2(0.0);
    // The two lights breathe: they swell towards the dark band between them and draw back.
    drift.y += 0.020 * wave(time / 13.0) * wave(at.y - 0.01);
    // Their rims ripple, as if seen through moving water.
    drift.y += 0.016 * wave(at.x * 0.9 - time / 17.0);
    drift.x += 0.018 * wave(at.y * 0.8 + time / 19.0);
    // A finer swirl keeps the curve from moving as one rigid shape.
    drift += 0.007 * vec2(wave(at.y * 1.9 - at.x * 0.6 - time / 11.0), wave(at.x * 2.1 + at.y * 0.5 + time / 9.0));

    // The grid's outer colours sit on the section's edges, so they are half a texel in.
    vec2 cells = vec2(textureSize(grid, 0));
    vec2 point = clamp(at + drift * strength, 0.0, 1.0);
    vec3 light = texture(grid, (point * (cells - 1.0) + 0.5) / cells).rgb;

    // A faint sheen crosses the lights diagonally.
    light *= 1.0 + 0.035 * strength * wave(at.x * 0.7 + at.y * 0.5 - time / 15.0);

    // Noise of half a level, because a gradient this soft shows bands without it.
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    colour = vec4(light + (noise - 0.5) / 255.0, 1.0);
}`

// The colours as a texture: one texel each, row by row.
function toPixels(colours: string[][]) {
    const columns = colours.length
    const pixels = new Uint8Array(columns * colours[0].length * 4)
    colours.forEach((column, x) =>
        column.forEach((colour, y) => {
            const rgb = parseInt(colour.slice(1), 16)
            pixels.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], (y * columns + x) * 4)
        }),
    )
    return pixels
}

function createProgram(gl: WebGL2RenderingContext) {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)
        if (!shader) return null
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

// `colours` is columns of "#rrggbb", spread evenly from edge to edge. Runs while the canvas is on screen. Returns a function that stops it, or null when
// WebGL2 isn't available.
export function animateBackdrop(canvas: HTMLCanvasElement, colours: string[][], { onFirstFrame, onContextLost }: { onFirstFrame: () => void; onContextLost: () => void }) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" })
    const program = gl && createProgram(gl)
    if (!gl || !program) return null

    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, colours.length, colours[0].length, 0, gl.RGBA, gl.UNSIGNED_BYTE, toPixels(colours))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const uniforms = {
        size: gl.getUniformLocation(program, "size"),
        time: gl.getUniformLocation(program, "time"),
        strength: gl.getUniformLocation(program, "strength"),
    }

    let frame = 0
    let previous = 0
    let seconds = 0
    let drawn = false

    const draw = () => {
        const progress = Math.min(seconds / EASE_IN_SECONDS, 1)
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(uniforms.size, canvas.width, canvas.height)
        gl.uniform1f(uniforms.time, seconds)
        gl.uniform1f(uniforms.strength, progress * progress * (3 - 2 * progress))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        if (drawn) return
        drawn = true
        onFirstFrame()
    }

    const tick = (now: number) => {
        frame = requestAnimationFrame(tick)
        if (now - previous < FRAME_MS) return
        // Time off screen or in a background tab doesn't count, so the drift carries on
        // from where it stopped instead of jumping.
        seconds += Math.min(now - previous, 100) / 1000
        previous = now
        draw()
    }

    const resize = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect
        if (!width || !height) return
        canvas.width = Math.ceil(width * SCALE)
        canvas.height = Math.ceil(height * SCALE)
        // Resizing clears a canvas, so it's redrawn before the browser paints.
        draw()
    })
    resize.observe(canvas)

    const visible = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame)
        if (!entry.isIntersecting) return
        previous = performance.now()
        frame = requestAnimationFrame(tick)
    })
    visible.observe(canvas)

    const stop = () => {
        cancelAnimationFrame(frame)
        resize.disconnect()
        visible.disconnect()
        canvas.removeEventListener("webglcontextlost", lost)
    }
    const lost = () => {
        stop()
        onContextLost()
    }
    canvas.addEventListener("webglcontextlost", lost)

    return () => {
        stop()
        // Browsers limit how many contexts can be open, and free them late on their own.
        gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
}
