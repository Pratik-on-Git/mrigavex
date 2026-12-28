import { isLinked, startProgram, type Frame } from "./stage"

// Draws the hero's horse into the background's canvas and brings it to life: the head sways
// from the neck and turns a little towards the mouse, the reflections ripple and a sheen
// passes over the metal. It takes over from the images in HomeHero, whose picture it copies
// exactly before anything moves: three layers, ever more blurred towards the bottom.

// Must match the blurs of the images in HomeHero (cqw ÷ 100).
const SOFT_BLUR = 0.0055
const SOFTEST_BLUR = 0.0164
// The blurred layers are small, because they hold no detail, with room around the horse
// for the blur to spread into, as a share of its width.
const BLUR_SIZE = 640
const ROOM = 0.08
// How long the motion takes to build up once the canvas has taken over.
const EASE_IN_SECONDS = 1.8
// Where the head turns from, in shares of the picture. The mane is cropped along the right
// edge, so nothing may move there, and close to it nothing should move much.
const NECK = [0.9, 0.62]

// One direction of a Gaussian blur. Outside the picture is transparent, as in CSS.
const BLUR = `#version 300 es
precision highp float;
uniform sampler2D source;
uniform vec2 along;
uniform float sigma;
uniform float room;
out vec4 colour;

vec4 read(vec2 at) {
    vec2 inside = step(0.0, at) * step(at, vec2(1.0));
    return texture(source, at) * inside.x * inside.y;
}

void main() {
    vec2 at = gl_FragCoord.xy / ${BLUR_SIZE}.0 * (1.0 + 2.0 * room) - room;
    vec4 sum = vec4(0.0);
    float total = 0.0;
    for (int i = -30; i <= 30; i++) {
        float x = float(i) / 10.0;
        float weight = exp(-0.5 * x * x);
        sum += weight * read(at + along * x * sigma);
        total += weight;
    }
    colour = sum / total;
}`

const HORSE = `#version 300 es
precision highp float;
uniform sampler2D sharp;
uniform sampler2D soft;
uniform sampler2D softest;
// The canvas in pixels, and where the horse lies on it: left, top, width, height.
uniform vec2 size;
uniform vec4 box;
// Blocks of text over the horse, in its own units: left, top, right, bottom.
uniform vec4 texts[2];
uniform float time;
uniform float strength;
// How far the head is tilted (radians) and turned (share of its length).
uniform vec2 pose;
out vec4 colour;

const vec2 NECK = vec2(${NECK.join(", ")});

vec4 blurred(sampler2D layer, vec2 at) { return texture(layer, (at + ${ROOM}) / ${(1 + 2 * ROOM).toFixed(2)}); }

void main() {
    vec2 at = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - box.xy) / box.zw;

    // Nothing moves behind the text, or pale metal could slide under it.
    float free = strength;
    for (int i = 0; i < 2; i++) {
        vec2 outside = max(max(texts[i].xy - at, at - texts[i].zw), 0.0);
        free *= smoothstep(0.0, 0.14, length(outside));
    }

    // The head moves as one, the neck gives way, and the chest and the cropped edge hold.
    float loose = free * (1.0 - smoothstep(0.78, 0.98, at.x)) * (1.0 - smoothstep(0.52, 0.92, at.y));
    vec2 arm = at - NECK;
    float tilt = pose.x * loose;
    vec2 from = NECK + vec2(arm.x * cos(tilt) + arm.y * sin(tilt), arm.y * cos(tilt) - arm.x * sin(tilt));
    from.x -= arm.x * pose.y * loose;

    vec4 low = blurred(softest, from);
    vec4 middle = blurred(soft, from);
    // Well inside the outline the reflections ripple; the outline itself stays crisp.
    vec2 ripple = 0.0055 * vec2(sin(from.y * 13.0 + from.x * 5.0 + time * 1.5), sin(from.x * 11.0 - from.y * 4.0 - time * 1.3));
    vec2 inner = clamp(from + ripple * free * smoothstep(0.96, 1.0, middle.a), 0.0, 1.0);
    vec2 inside = step(0.0, from) * step(from, vec2(1.0));
    vec4 high = texture(sharp, inner, -0.6) * inside.x * inside.y;

    // The same fades as the images' masks.
    colour = low * clamp((from.y - 0.6) / 0.05, 0.0, 1.0);
    middle *= clamp((from.y - 0.45) / 0.05, 0.0, 1.0) * clamp((0.82 - from.y) / 0.17, 0.0, 1.0);
    colour = middle + colour * (1.0 - middle.a);
    high *= clamp((0.65 - from.y) / 0.15, 0.0, 1.0);
    colour = high + colour * (1.0 - high.a);

    // A band of light crosses the metal every six seconds, and only what already shines
    // answers it. It brightens by the room each colour has left, because clipping would
    // turn the pale metal pink, and leaves the blurred body alone.
    float across = at.x * 0.8 + at.y * 0.6 - (fract(time / 6.0) * 3.0 - 0.8);
    float shine = dot(colour.rgb, vec3(0.2126, 0.7152, 0.0722)) / max(colour.a, 0.001);
    float sheen = exp(-across * across * 30.0) * smoothstep(0.04, 0.5, shine) * (1.0 - smoothstep(0.45, 0.75, at.y)) * free;
    colour.rgb += 1.2 * sheen * colour.rgb * (1.0 - colour.rgb / max(colour.a, 0.001));

    // Half a level of noise, because the blurred body shows bands without it.
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    colour.rgb += (noise - 0.5) / 255.0 * colour.a;
}`

export type HorseOptions = {
    // The images it takes over from. The last one is the sharp layer.
    images: HTMLImageElement[]
    texts: HTMLElement[]
    // Called right after the horse is first drawn, to hide the images in the same frame.
    onShown: () => void
}

// Starts compiling, so it can be waited for together with the background's shaders.
export const startHorsePrograms = (gl: WebGL2RenderingContext) => [startProgram(gl, BLUR), startProgram(gl, HORSE)]

function createTexture(gl: WebGL2RenderingContext, filter: number) {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return texture
}

// Uses texture units 2 to 4. Null if the shaders didn't compile: the images then stay.
export function createHorse(gl: WebGL2RenderingContext, [blur, painter]: WebGLProgram[], { images, texts, onShown }: HorseOptions) {
    const image = images.at(-1)
    if (!image || !isLinked(gl, blur) || !isLinked(gl, painter)) return null

    const uniform = (name: string) => gl.getUniformLocation(painter, name)
    const uniforms = { size: uniform("size"), box: uniform("box"), texts: uniform("texts"), time: uniform("time"), strength: uniform("strength"), pose: uniform("pose") }
    gl.useProgram(painter)
    ;["sharp", "soft", "softest"].forEach((name, i) => gl.uniform1i(uniform(name), 2 + i))

    let textures: WebGLTexture[] = []
    let stopped = false
    let shownAt = -1
    // The horse on the canvas in CSS pixels.
    let place = { left: 0, top: 0, width: 1, height: 1 }

    const blurLayer = (sharp: WebGLTexture, sigma: number) => {
        gl.useProgram(blur)
        gl.viewport(0, 0, BLUR_SIZE, BLUR_SIZE)
        gl.uniform1i(gl.getUniformLocation(blur, "source"), 2)
        const target = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, target)
        // The second pass reads the first one's result, which has the room already.
        const [across, both] = [true, false].map((first) => {
            const texture = createTexture(gl, gl.LINEAR)
            gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, BLUR_SIZE, BLUR_SIZE)
            return { first, texture }
        })
        for (const { first, texture } of [across, both]) {
            gl.bindTexture(gl.TEXTURE_2D, first ? sharp : across.texture)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
            const [share, ratio] = first ? [sigma, 1] : [sigma / (1 + 2 * ROOM), image.naturalWidth / image.naturalHeight]
            gl.uniform1f(gl.getUniformLocation(blur, "room"), first ? ROOM : 0)
            gl.uniform1f(gl.getUniformLocation(blur, "sigma"), share * ratio)
            gl.uniform2f(gl.getUniformLocation(blur, "along"), first ? 1 : 0, first ? 0 : 1)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.deleteFramebuffer(target)
        gl.deleteTexture(across.texture)
        return both.texture
    }

    // Copies the image the page has already loaded. The browser may swap in a larger file
    // when the window grows, and then this runs again.
    const load = async () => {
        if (!image.naturalWidth) return
        // Decoded in the background, unlike handing WebGL the image itself.
        const bitmap = await createImageBitmap(image, { premultiplyAlpha: "premultiply" }).catch(() => null)
        if (!bitmap) return
        if (!stopped && !gl.isContextLost()) {
            textures.forEach((texture) => gl.deleteTexture(texture))
            gl.activeTexture(gl.TEXTURE2)
            const sharp = createTexture(gl, gl.LINEAR_MIPMAP_LINEAR)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
            gl.generateMipmap(gl.TEXTURE_2D)
            textures = [sharp, blurLayer(sharp, SOFT_BLUR), blurLayer(sharp, SOFTEST_BLUR)]
            textures.forEach((texture, i) => {
                gl.activeTexture(gl.TEXTURE2 + i)
                gl.bindTexture(gl.TEXTURE_2D, texture)
            })
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
        }
        bitmap.close()
    }
    image.addEventListener("load", load)
    if (image.complete) void load()

    return {
        resize(canvas: HTMLCanvasElement, width: number, height: number) {
            const [outer, inner] = [canvas.getBoundingClientRect(), image.getBoundingClientRect()]
            place = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height }
            const [x, y] = [canvas.width / width, canvas.height / height]
            gl.useProgram(painter)
            gl.uniform2f(uniforms.size, canvas.width, canvas.height)
            gl.uniform4f(uniforms.box, place.left * x, place.top * y, place.width * x, place.height * y)
            const boxes = texts.slice(0, 2).flatMap((text) => {
                const box = text.getBoundingClientRect()
                return [(box.left - inner.left) / inner.width, (box.top - inner.top) / inner.height, (box.right - inner.left) / inner.width, (box.bottom - inner.top) / inner.height]
            })
            if (boxes.length) gl.uniform4fv(uniforms.texts, boxes)
        },
        draw({ seconds, lean }: Frame) {
            if (!textures.length) return
            const first = shownAt < 0
            if (first) shownAt = seconds
            const progress = Math.min((seconds - shownAt) / EASE_IN_SECONDS, 1)
            // Towards the mouse, measured from the middle of the head.
            const reach = (from: number, length: number) => (Math.max(-1, Math.min(1, from / length)) || 0) * lean.weight
            const lookDown = reach(lean.y - place.top - place.height * 0.35, place.height)
            const lookAway = reach(lean.x - place.left - place.width * 0.4, place.width * 1.5)
            const tilt = 0.042 * Math.sin(seconds * 0.95) + 0.012 * Math.sin(seconds * 1.6 + 1) - 0.026 * lookDown
            const turn = 0.026 * Math.sin(seconds * 0.68 + 0.6) - 0.022 * lookAway

            gl.useProgram(painter)
            gl.uniform1f(uniforms.time, seconds)
            gl.uniform1f(uniforms.strength, progress * progress * (3 - 2 * progress))
            gl.uniform2f(uniforms.pose, tilt, turn)
            // Only the horse and the room around it are drawn.
            const canvas = gl.canvas as HTMLCanvasElement
            const scale = canvas.height / canvas.clientHeight
            const room = place.width * ROOM
            gl.enable(gl.SCISSOR_TEST)
            gl.scissor(
                Math.floor((place.left - room) * scale),
                Math.floor(canvas.height - (place.top + place.height + room) * scale),
                Math.ceil((place.width + 2 * room) * scale),
                Math.ceil((place.height + 2 * room) * scale),
            )
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            gl.disable(gl.BLEND)
            gl.disable(gl.SCISSOR_TEST)
            if (first) onShown()
        },
        stop() {
            stopped = true
            image.removeEventListener("load", load)
        },
    }
}
