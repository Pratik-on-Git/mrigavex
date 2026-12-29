import { bindColours, closeCanvas, compiled, openCanvas, runStage, startProgram } from "./stage"

// Draws the Vision backdrop's grid of colours in WebGL2 and sets it flowing. The canvas
// starts as exactly the picture VisionBackdrop shows before it, and the motion grows from it.

// Canvas pixels per CSS pixel. Everything drawn is soft, so the browser can stretch it
// without it showing, and a frame is a quarter of the work, or less on dense screens.
const SCALE = 0.5
// How long the motion takes to build up from the still picture.
const EASE_IN_SECONDS = 2.5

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

// `colours` is columns of "#rrggbb", spread evenly from edge to edge. Runs while the canvas is
// on screen. Returns a function that stops it, or null when WebGL2 isn't available or the page
// has gone. `section` is what the pointer is followed over, and holds the headline that has
// to stay readable.
export async function animateBackdrop(
    section: HTMLElement,
    canvas: HTMLCanvasElement,
    colours: string[][],
    { signal, onFirstFrame, onContextLost }: { signal: AbortSignal; onFirstFrame: () => void; onContextLost: () => void },
) {
    const gl = openCanvas(canvas)
    if (!gl) return null
    const program = startProgram(gl, FRAGMENT)
    if (!(await compiled(gl, program, signal))) {
        closeCanvas(gl)
        return null
    }

    gl.useProgram(program)
    bindColours(gl, colours)
    const uniforms = {
        area: gl.getUniformLocation(program, "area"),
        size: gl.getUniformLocation(program, "size"),
        pointer: gl.getUniformLocation(program, "pointer"),
        copyEdge: gl.getUniformLocation(program, "copyEdge"),
        time: gl.getUniformLocation(program, "time"),
        strength: gl.getUniformLocation(program, "strength"),
    }

    let [width, height, copyEdge] = [0, 0, 0]

    return runStage({
        gl,
        canvas,
        section,
        onFirstFrame,
        onContextLost,
        resize: (newWidth, newHeight) => {
            width = newWidth
            height = newHeight
            copyEdge = measureCopy(section)
            canvas.width = Math.ceil(width * SCALE)
            canvas.height = Math.ceil(height * SCALE)
        },
        draw: ({ seconds, lean }) => {
            const progress = Math.min(seconds / EASE_IN_SECONDS, 1)
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.uniform2f(uniforms.area, width / 1000, height / 1000)
            gl.uniform2f(uniforms.size, canvas.width, canvas.height)
            gl.uniform1f(uniforms.copyEdge, copyEdge / 1000)
            gl.uniform3f(uniforms.pointer, lean.x / 1000, lean.y / 1000, lean.weight)
            gl.uniform1f(uniforms.time, seconds)
            gl.uniform1f(uniforms.strength, progress * progress * (3 - 2 * progress))
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        },
    })
}
