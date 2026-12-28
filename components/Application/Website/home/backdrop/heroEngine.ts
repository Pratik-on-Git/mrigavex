import { createHorse, startHorsePrograms, type HorseOptions } from "./heroHorse"
import { PICTURE, TONES, WEAVE } from "./heroPicture"
import { bindColours, isLinked, openCanvas, runStage, startProgram, whenCompiled } from "./stage"

// Draws the hero's background in WebGL2: the traced field of colour, drifting like slow
// liquid, under a grain that stays still. It starts as exactly the design's picture, and
// the motion grows from it and keeps swinging around it.

// The grain is fine enough to need the screen's own pixels, up to this many per CSS pixel
// and this many in all, so that a 4K screen doesn't pay for detail nobody can see.
const MAX_SCALE = 2
const MAX_PIXELS = 4_500_000
// How long the motion takes to build up from the still picture.
const EASE_IN_SECONDS = 1.8
// The grain repeats after this many of the picture's pixels.
const GRAIN_SIZE = 512
const MAX_TEXTS = 2
// The grain was measured from the original file. On the page, image compression had always
// softened it to about this share, and that is the look being matched.
const GRAIN_STRENGTH = 0.75

// Weaves the grain once, into a texture: white noise through the filter measured from the
// picture. It wraps around, so that its copies join without a seam.
const GRAIN = `#version 300 es
precision highp float;
precision highp int;
uniform float weave[${WEAVE.length}];
out vec4 grain;

float noise(ivec2 at) {
    uvec2 q = uvec2((at + ${GRAIN_SIZE}) % ${GRAIN_SIZE});
    uint h = q.x * 0x9E3779B1u ^ (q.y * 0x85EBCA77u + 0x165667B1u);
    h = (h ^ (h >> 15)) * 0x2C1B3C6Du;
    h = (h ^ (h >> 12)) * 0x297A2D39u;
    h ^= h >> 15;
    // Evenly spread, with a standard deviation of 1.
    return (float(h >> 8) / 16777215.0 - 0.5) * 3.4641;
}

void main() {
    const int LAST = ${WEAVE.length * 2 - 2};
    const int SIDE = ${Math.sqrt(WEAVE.length * 2 - 1)};
    float sum = 0.0;
    for (int i = 0; i <= LAST; i++) {
        sum += weave[min(i, LAST - i)] * noise(ivec2(gl_FragCoord.xy) + ivec2(i % SIDE, i / SIDE) - SIDE / 2);
    }
    // Four standard deviations either way fit in the texture's 0 to 1.
    grain = vec4(sum / 8.0 + 0.5);
}`

const PAINT = `#version 300 es
precision highp float;
uniform sampler2D grid;
uniform sampler2D grain;
uniform vec4 tones[${TONES.length}];
// The canvas in pixels, and where the picture lies on it: left, top, width, height.
uniform vec2 size;
uniform vec4 frame;
// How many times the grain repeats across the picture, and down it.
uniform vec2 repeats;
uniform float time;
uniform float strength;
// Where the light leans, across the picture, and how strongly (0 to 1).
uniform vec3 pointer;
// The blocks of text over the picture: left, top, right and bottom, in heights.
uniform vec4 texts[${MAX_TEXTS}];
out vec4 colour;

// The picture's shape. Distances are in its heights, so that they're alike both ways.
const vec2 SHAPE = vec2(${(PICTURE.width / PICTURE.height).toFixed(4)}, 1.0);
const vec3 SKY = vec3(0.36, 0.62, 1.0);

float luma(vec3 light) { return dot(light, vec3(0.2126, 0.7152, 0.0722)); }

// A cubic B-spline through the control colours. Each of the four reads lets the texture's
// own blending do the work of four.
vec3 picture(vec2 at) {
    vec2 cells = vec2(textureSize(grid, 0));
    vec2 p = clamp(at, 0.0, 1.0) * (cells - 1.0);
    vec2 cell = floor(p);
    vec2 f = p - cell;
    vec2 g = 1.0 - f;
    vec2 w0 = g * g * g / 6.0;
    vec2 w1 = (3.0 * f * f * f - 6.0 * f * f + 4.0) / 6.0;
    vec2 w3 = f * f * f / 6.0;
    vec2 near = w0 + w1;
    vec2 far = 1.0 - near;
    vec2 a = (cell - 0.5 + w1 / near) / cells;
    vec2 b = (cell + 1.5 + w3 / far) / cells;
    return near.y * (near.x * texture(grid, a).rgb + far.x * texture(grid, vec2(b.x, a.y)).rgb)
        + far.y * (near.x * texture(grid, vec2(a.x, b.y)).rgb + far.x * texture(grid, b).rgb);
}

// 1 behind the text, fading to 0 around it.
float behindText(vec2 p) {
    float most = 0.0;
    for (int i = 0; i < ${MAX_TEXTS}; i++) {
        vec2 outside = max(max(texts[i].xy - p, p - texts[i].zw), 0.0);
        most = max(most, 1.0 - smoothstep(0.0, 0.16, length(outside)));
    }
    return most;
}

// Two passes of waves, the second bent by the first, so they fold like a liquid. Their
// speeds share no common beat, so it never visibly repeats, and they average out to no
// movement at all, so the picture stays the design's.
vec2 drift(vec2 p) {
    vec2 q = p;
    q += 0.056 * vec2(sin(q.y * 3.3 + time * 0.68), sin(q.x * 3.1 - time * 0.79));
    q += 0.024 * vec2(sin(q.y * 7.1 - time * 0.93 + 1.7), sin(q.x * 6.3 + time * 1.07 + 4.1));
    return q - p;
}

void main() {
    vec2 at = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - frame.xy) / frame.zw;
    vec2 p = at * SHAPE;

    // The left edge is the picture's steepest and lies next to the copy, so it moves less.
    vec2 bend = drift(p) * mix(0.45, 1.0, smoothstep(0.1, 0.75, p.x));
    vec2 toPointer = pointer.xy * SHAPE - p;
    float near = pointer.z * exp(-dot(toPointer, toPointer) * 9.0);
    bend += toPointer * near * 0.1;
    vec3 light = picture(at + bend * strength / SHAPE);

    // A slow swell of light travels along the blue, and leaves black and white alone.
    float blue = light.b - light.r;
    float swell = sin(p.x * 2.6 - p.y * 3.4 + bend.x * 8.0 - time * 1.0);
    light *= 1.0 + strength * blue * 0.3 * swell;
    // The light gathers a little at the pointer, wherever the picture isn't pale already.
    light += strength * near * 0.12 * SKY * (1.0 - luma(light));

    // Behind the text the picture may turn darker than the design but never lighter, or the
    // drift would carry pale light under white letters.
    float held = behindText(p);
    if (held > 0.0) light = mix(light, min(light, picture(at)), held);

    // The grain is part of the paper, not of the light: it doesn't move, and only its
    // strength follows the tone under it.
    float tone = clamp(luma(light), 0.0, 1.0) * ${(TONES.length - 1).toFixed(1)};
    int index = min(int(tone), ${TONES.length - 2});
    vec4 weight = mix(tones[index], tones[index + 1], tone - float(index));
    float n = (texture(grain, at * repeats).r - 0.5) * 8.0;
    light += weight.rgb / 255.0 * (n + weight.a * (n * n - 1.0));

    colour = vec4(light, 1.0);
}`

// Draws the grain into a texture, and leaves it bound.
function weaveGrain(gl: WebGL2RenderingContext, program: WebGLProgram) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(GRAIN_SIZE) + 1, gl.R8, GRAIN_SIZE, GRAIN_SIZE)
    const target = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0)
    gl.useProgram(program)
    gl.uniform1fv(gl.getUniformLocation(program, "weave"), WEAVE)
    gl.viewport(0, 0, GRAIN_SIZE, GRAIN_SIZE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(target)
    gl.deleteProgram(program)
    // Smaller copies, blended between, shrink the grain the way an image shrinks.
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
}

type Options = {
    // Covers exactly the area the picture is stretched over, which on phones is larger than
    // the canvas.
    picture: HTMLElement
    still: boolean
    // Up to MAX_TEXTS blocks of text that have to stay readable.
    texts: HTMLElement[]
    // The horse is drawn over the background once this says the canvas hides what's behind it.
    horse: Omit<HorseOptions, "texts"> & { mayShow: () => boolean }
    onFirstFrame: () => void
    // The canvas can't be drawn, from the start or any more.
    onFail: () => void
}

// `colours` is the control colours, in columns of "#rrggbb". Runs while the canvas is on
// screen. Returns a function that stops it.
export function animateHero(section: HTMLElement, canvas: HTMLCanvasElement, colours: string[][], options: Options) {
    const gl = openCanvas(canvas)
    if (!gl) {
        options.onFail()
        return () => {}
    }
    const [weaver, painter] = [startProgram(gl, GRAIN), startProgram(gl, PAINT)]
    // With reduced motion the horse stays the image it is.
    const horsePrograms = options.still ? [] : startHorsePrograms(gl)
    let stop = whenCompiled(gl, [weaver, painter, ...horsePrograms], () => {
        if (isLinked(gl, weaver) && isLinked(gl, painter)) stop = start(gl, weaver, painter, horsePrograms, section, canvas, colours, options)
        else options.onFail()
    })
    return () => stop()
}

function start(
    gl: WebGL2RenderingContext,
    weaver: WebGLProgram,
    painter: WebGLProgram,
    horsePrograms: WebGLProgram[],
    section: HTMLElement,
    canvas: HTMLCanvasElement,
    colours: string[][],
    { picture, texts, still, horse: horseOptions, onFirstFrame, onFail }: Options,
) {
    gl.activeTexture(gl.TEXTURE1)
    weaveGrain(gl, weaver)
    gl.activeTexture(gl.TEXTURE0)
    bindColours(gl, colours)

    gl.useProgram(painter)
    const uniform = (name: string) => gl.getUniformLocation(painter, name)
    gl.uniform1i(uniform("grid"), 0)
    gl.uniform1i(uniform("grain"), 1)
    gl.uniform4fv(uniform("tones"), TONES.flatMap(([red, green, blue, lopsided]) => [red * GRAIN_STRENGTH, green * GRAIN_STRENGTH, blue * GRAIN_STRENGTH, lopsided]))
    const uniforms = { size: uniform("size"), frame: uniform("frame"), repeats: uniform("repeats"), time: uniform("time"), strength: uniform("strength"), pointer: uniform("pointer"), texts: uniform("texts") }

    const horse = horsePrograms.length ? createHorse(gl, horsePrograms, { ...horseOptions, texts }) : null

    // Where the picture lies on the canvas, in CSS pixels.
    let frame = { left: 0, top: 0, width: 1, height: 1 }

    const stop = runStage({
        gl,
        canvas,
        section,
        still,
        onFirstFrame,
        onContextLost: onFail,
        resize: (width, height) => {
            const scale = Math.min(window.devicePixelRatio, MAX_SCALE, Math.sqrt(MAX_PIXELS / (width * height)))
            canvas.width = Math.round(width * scale)
            canvas.height = Math.round(height * scale)
            const [outer, inner] = [canvas.getBoundingClientRect(), picture.getBoundingClientRect()]
            frame = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height }
            const [x, y] = [canvas.width / width, canvas.height / height]
            horse?.resize(canvas, width, height)
            gl.useProgram(painter)
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.uniform2f(uniforms.size, canvas.width, canvas.height)
            const boxes = texts.slice(0, MAX_TEXTS).flatMap((text) => {
                const box = text.getBoundingClientRect()
                return [box.left - inner.left, box.top - inner.top, box.right - inner.left, box.bottom - inner.top].map(
                    (edge, i) => (i % 2 ? edge / inner.height : (edge / inner.width) * (PICTURE.width / PICTURE.height)),
                )
            })
            if (boxes.length) gl.uniform4fv(uniforms.texts, boxes)
            gl.uniform4f(uniforms.frame, frame.left * x, frame.top * y, frame.width * x, frame.height * y)
            // Grain that's larger than a screen pixel turns into blobs, as on a phone, where
            // the picture is zoomed in, so there it's drawn finer than in the picture.
            gl.uniform2f(uniforms.repeats, Math.max(PICTURE.width, frame.width * x) / GRAIN_SIZE, Math.max(PICTURE.height, frame.height * y) / GRAIN_SIZE)
        },
        draw: (moment) => {
            const { seconds, lean } = moment
            gl.useProgram(painter)
            const progress = Math.min(seconds / EASE_IN_SECONDS, 1)
            gl.uniform1f(uniforms.time, seconds)
            gl.uniform1f(uniforms.strength, progress * progress * (3 - 2 * progress))
            gl.uniform3f(uniforms.pointer, (lean.x - frame.left) / frame.width, (lean.y - frame.top) / frame.height, lean.weight)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (horseOptions.mayShow()) horse?.draw(moment)
        },
    })
    return () => {
        horse?.stop()
        stop()
    }
}
