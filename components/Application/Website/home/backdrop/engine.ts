// Draws the Vision backdrop's grid of colours in WebGL2 and sets it flowing. The canvas
// starts as exactly the picture VisionBackdrop draws in SVG, and the motion grows from it.

// Canvas pixels per CSS pixel. Everything drawn is soft, so the browser can stretch it
// without it showing, and a frame is a quarter of the work, or less on dense screens.
const SCALE = 0.5
// How long the motion takes to build up from the still picture.
const EASE_IN_SECONDS = 2.5
// How quickly the light follows the pointer, and fades in and out with it (per second).
const POINTER_SPEED = 3.5

const VERTEX = `#version 300 es
void main() {
    // One triangle that covers the canvas.
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D grid;
// The section in units of 1000 CSS px, so that shapes keep their size on every screen.
uniform vec2 area;
uniform vec2 size;
uniform float time;
uniform float strength;
// Where the light leans: x and y in the same units, then how strongly (0 to 1).
uniform vec3 pointer;
// The right-hand end of the headline, in the same units.
uniform float copyEdge;
out vec4 colour;

const vec3 SKY = vec3(0.39, 0.73, 1.0);
const vec3 VIOLET = vec3(0.55, 0.36, 1.0);
const vec3 ROSE = vec3(0.93, 0.62, 1.0);

float luma(vec3 light) { return dot(light, vec3(0.2126, 0.7152, 0.0722)); }

vec3 picture(vec2 at) {
    // The grid's outer colours sit on the section's edges, so they are half a texel in.
    vec2 cells = vec2(textureSize(grid, 0));
    return texture(grid, (clamp(at, 0.0, 1.0) * (cells - 1.0) + 0.5) / cells).rgb;
}

// Each pass bends the plane by waves that the next pass then bends again, which turns
// plain sines into the folding motion of a liquid. The speeds share no common beat, so
// it never visibly repeats.
vec2 flow(vec2 p) {
    vec2 q = p;
    q += 0.048 * vec2(sin(q.y * 3.1 + time * 0.40), sin(q.x * 3.7 - time * 0.46));
    q += 0.030 * vec2(sin(q.y * 6.3 - time * 0.53 + 1.7), sin(q.x * 5.9 + time * 0.62 + 4.1));
    q += 0.012 * vec2(sin(q.y * 11.0 + time * 0.73 + 2.6), sin(q.x * 10.3 - time * 0.85 + 0.8));
    return q;
}

void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
    vec2 p = at * area;

    vec2 toPointer = pointer.xy - p;
    float near = pointer.z * exp(-dot(toPointer, toPointer) * 14.0);

    vec2 q = flow(p) + toPointer * near * 0.22;
    vec3 light = picture(at + (q - p) / area * strength);
    float bright = luma(light);

    // Where light turns to dark, the rim shifts between blue, violet and rose.
    float rim = smoothstep(0.02, 0.22, bright) * (1.0 - smoothstep(0.3, 0.62, bright));
    float hue = sin(q.x * 4.2 - q.y * 5.0 + time * 0.5);
    vec3 tint = mix(mix(VIOLET, SKY, smoothstep(-0.9, 0.3, hue)), ROSE, smoothstep(0.45, 1.0, hue));
    light += strength * rim * tint * 0.11;

    // The light also glows a little where it gathers at the pointer.
    light += strength * near * 0.09 * mix(VIOLET, SKY, 0.5);

    // The flow can carry the palest light behind the copy, so there it's held to a level
    // that white text stays readable on, and what it loses in brightness it gains in
    // violet, or it would turn grey. The scrim above the canvas darkens towards the
    // bottom, so the limit rises with it.
    float limit = 0.42 / (1.0 - 0.76 * (at.y + 0.437) / 1.796);
    float level = luma(light);
    float held = level * pow(1.0 + pow(level / limit, 6.0), -1.0 / 6.0);
    float lost = 1.0 - held / max(level, 0.001);
    vec3 dusk = mix(light * (1.0 - lost), held * vec3(0.98, 0.90, 1.75), smoothstep(0.0, 0.45, lost) * 0.8);
    light = mix(light, dusk, strength * (1.0 - smoothstep(copyEdge, copyEdge + 0.28, p.x)));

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

// How far right the headline's text reaches, in CSS pixels from the section's left. Its
// lines are blocks as wide as the column, so the text itself is measured.
function measureCopy(section: HTMLElement) {
    const left = section.getBoundingClientRect().left
    const range = document.createRange()
    const ends = [...section.querySelectorAll("h2 > span")].map((line) => {
        range.selectNodeContents(line)
        return range.getBoundingClientRect().right - left
    })
    return Math.max(0, ...ends)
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
// WebGL2 isn't available. `section` is what the pointer is followed over, and holds the
// headline that has to stay readable.
export function animateBackdrop(section: HTMLElement, canvas: HTMLCanvasElement, colours: string[][], { onFirstFrame, onContextLost }: { onFirstFrame: () => void; onContextLost: () => void }) {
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
        area: gl.getUniformLocation(program, "area"),
        size: gl.getUniformLocation(program, "size"),
        pointer: gl.getUniformLocation(program, "pointer"),
        copyEdge: gl.getUniformLocation(program, "copyEdge"),
        time: gl.getUniformLocation(program, "time"),
        strength: gl.getUniformLocation(program, "strength"),
    }

    let frame = 0
    let previous = 0
    let seconds = 0
    let drawn = false
    let [width, height, copyEdge] = [0, 0, 0]
    // The light's current lean, and where the pointer is asking it to go.
    const lean = { x: 0, y: 0, weight: 0 }
    const target = { x: 0, y: 0, weight: 0 }

    const draw = () => {
        const progress = Math.min(seconds / EASE_IN_SECONDS, 1)
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(uniforms.area, width / 1000, height / 1000)
        gl.uniform2f(uniforms.size, canvas.width, canvas.height)
        gl.uniform1f(uniforms.copyEdge, copyEdge / 1000)
        gl.uniform3f(uniforms.pointer, lean.x / 1000, lean.y / 1000, lean.weight)
        gl.uniform1f(uniforms.time, seconds)
        gl.uniform1f(uniforms.strength, progress * progress * (3 - 2 * progress))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        if (drawn) return
        drawn = true
        onFirstFrame()
    }

    const tick = (now: number) => {
        frame = requestAnimationFrame(tick)
        // Time off screen or in a background tab doesn't count, so the motion carries on
        // from where it stopped instead of jumping.
        const elapsed = Math.min(Math.max(now - previous, 0), 100) / 1000
        seconds += elapsed
        previous = now
        const step = 1 - Math.exp(-elapsed * POINTER_SPEED)
        lean.x += (target.x - lean.x) * step
        lean.y += (target.y - lean.y) * step
        lean.weight += (target.weight - lean.weight) * step
        draw()
    }

    const resize = new ResizeObserver(([entry]) => {
        if (!entry.contentRect.width || !entry.contentRect.height) return
        width = entry.contentRect.width
        height = entry.contentRect.height
        copyEdge = measureCopy(section)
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
    section.addEventListener("pointermove", onPointerMove, { passive: true })
    section.addEventListener("pointerleave", onPointerLeave)

    const stop = () => {
        cancelAnimationFrame(frame)
        resize.disconnect()
        visible.disconnect()
        section.removeEventListener("pointermove", onPointerMove)
        section.removeEventListener("pointerleave", onPointerLeave)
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
