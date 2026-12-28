import { gsap } from "gsap"

// How far a button leans towards the mouse: a share of the mouse's distance from its middle,
// up to a limit. Wide buttons fill their card, so they hardly move.
const PULL = 0.22
const PULL_MAX = 11
const WIDE = 280
const WIDE_PULL_MAX = 3

type Point = { x: number; y: number }
type Flood = { layer: HTMLElement; glow: HTMLElement; circle: Point & { r: number }; moveGlow: (point: Point) => void }

const sizeOf = (button: HTMLElement) => ({ width: button.offsetWidth, height: button.offsetHeight })

// The radius that reaches every corner from there.
function reach(button: HTMLElement, { x, y }: Point) {
    const { width, height } = sizeOf(button)
    return Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 2
}

// The hero's opening moves its button with CSS. GSAP would take over from halfway.
const isOpening = (button: HTMLElement) => button.getAnimations().some((animation) => animation instanceof CSSAnimation)

// data-button: colour floods the button from where the mouse comes in and drains towards where
// it leaves, with a light under the mouse. The button leans after it and gives when pressed.
// From the keyboard the colour comes from the middle. The colours, and what the label and the
// arrow do meanwhile, are in app/globals.css (data-hot is set for as long as it's active).
// Everything is listened for on the document, so buttons that arrive later work too, and the
// flood is only in the page while it shows. Returns the cleanup.
export function watchButtons({ still }: { still: boolean }) {
    const floods = new Map<HTMLElement, Flood>()
    let hovered: HTMLElement | null = null
    let pressed: HTMLElement | null = null

    const buttonAt = (target: EventTarget | null) => {
        const button = target instanceof Element ? target.closest<HTMLElement>("[data-button]") : null
        return button?.matches(":disabled") ? null : button
    }
    const pointIn = (button: HTMLElement, event: PointerEvent): Point => {
        const box = button.getBoundingClientRect()
        const { width, height } = sizeOf(button)
        return { x: gsap.utils.clamp(0, width, event.clientX - box.left), y: gsap.utils.clamp(0, height, event.clientY - box.top) }
    }
    const middle = (button: HTMLElement): Point => {
        const { width, height } = sizeOf(button)
        return { x: width / 2, y: height / 2 }
    }

    const createFlood = (button: HTMLElement, from: Point): Flood => {
        const layer = document.createElement("span")
        const glow = document.createElement("span")
        layer.className = "button-flood"
        glow.className = "button-glow"
        layer.ariaHidden = "true"
        layer.append(glow)
        button.append(layer)
        gsap.set(glow, { xPercent: -50, yPercent: -50, ...from })
        const glowX = gsap.quickTo(glow, "x", { duration: 0.5, ease: "power3.out" })
        const glowY = gsap.quickTo(glow, "y", { duration: 0.5, ease: "power3.out" })
        const moveGlow = ({ x, y }: Point) => {
            glowX(x)
            glowY(y)
        }
        const flood = { layer, glow, circle: { ...from, r: 0 }, moveGlow }
        floods.set(button, flood)
        return flood
    }
    const draw = ({ layer, circle }: Flood) => {
        layer.style.clipPath = `circle(${Math.max(0, circle.r)}px at ${circle.x}px ${circle.y}px)`
    }
    const remove = (button: HTMLElement) => {
        const flood = floods.get(button)
        if (!flood) return
        gsap.killTweensOf([flood.circle, flood.glow, flood.layer])
        flood.layer.remove()
        floods.delete(button)
    }

    const enter = (button: HTMLElement, from: Point) => {
        if (button.dataset.hot !== undefined) return
        button.dataset.hot = ""
        // Coming back while it drains, it carries on from there.
        const flood = floods.get(button) ?? createFlood(button, from)
        if (still) {
            gsap.fromTo(flood.layer, { opacity: 0 }, { opacity: 1, duration: 0.15, overwrite: true })
            return
        }
        draw(flood)
        gsap.to(flood.circle, { r: reach(button, flood.circle), duration: 0.8, ease: "power3.out", overwrite: true, onUpdate: draw, onUpdateParams: [flood] })
    }
    const leave = (button: HTMLElement, to: Point) => {
        // The keyboard may still be on it.
        if (button.dataset.hot === undefined || (button !== hovered && button.matches(":focus-visible"))) return
        delete button.dataset.hot
        const flood = floods.get(button)
        if (!flood) return
        const done = () => remove(button)
        if (still) gsap.to(flood.layer, { opacity: 0, duration: 0.15, overwrite: true, onComplete: done })
        else gsap.to(flood.circle, { ...to, r: 0, duration: 0.6, ease: "power3.out", overwrite: true, onUpdate: draw, onUpdateParams: [flood], onComplete: done })
    }

    const lean = (button: HTMLElement, event: PointerEvent) => {
        if (still || isOpening(button)) return
        const box = button.getBoundingClientRect()
        const limit = button.offsetWidth > WIDE ? WIDE_PULL_MAX : PULL_MAX
        const pull = (distance: number) => gsap.utils.clamp(-limit, limit, distance * PULL)
        // Measured from where the button belongs, not from where it has been pulled to.
        const x = event.clientX - (box.left + box.width / 2 - Number(gsap.getProperty(button, "x")))
        const y = event.clientY - (box.top + box.height / 2 - Number(gsap.getProperty(button, "y")))
        gsap.to(button, { x: pull(x), y: pull(y), duration: 0.6, ease: "power3.out", overwrite: "auto" })
    }
    const settle = (button: HTMLElement) => {
        if (still || isOpening(button)) return
        gsap.to(button, { x: 0, y: 0, scale: 1, duration: 1.1, ease: "elastic.out(1, 0.5)", overwrite: "auto", clearProps: "transform" })
    }

    const unhover = (event?: PointerEvent) => {
        const button = hovered
        if (!button) return
        hovered = null
        leave(button, event ? pointIn(button, event) : middle(button))
        settle(button)
    }
    // A finger has no hover, and would leave the button stuck in it.
    const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return
        const button = buttonAt(event.target)
        if (button !== hovered) {
            unhover(event)
            hovered = button
            if (button) enter(button, pointIn(button, event))
        }
        if (!button) return
        if (!still) floods.get(button)?.moveGlow(pointIn(button, event))
        lean(button, event)
    }
    const onOut = () => unhover()
    const onDown = (event: PointerEvent) => {
        const button = buttonAt(event.target)
        if (!button || still || isOpening(button)) return
        pressed = button
        gsap.to(button, { scale: 0.96, duration: 0.2, ease: "power2.out", overwrite: "auto" })
    }
    const onUp = () => {
        if (!pressed) return
        // Under the mouse it stays where it leans.
        if (pressed === hovered) gsap.to(pressed, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.5)", overwrite: "auto" })
        else settle(pressed)
        pressed = null
    }
    const onFocusIn = (event: FocusEvent) => {
        const button = buttonAt(event.target)
        if (button?.matches(":focus-visible")) enter(button, middle(button))
    }
    const onFocusOut = (event: FocusEvent) => {
        const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-button]") : null
        if (button && button !== hovered) leave(button, middle(button))
    }

    const listening = new AbortController()
    const { signal } = listening
    document.addEventListener("pointerover", onMove, { signal, passive: true })
    document.addEventListener("pointermove", onMove, { signal, passive: true })
    document.documentElement.addEventListener("pointerleave", onOut, { signal })
    document.addEventListener("pointerdown", onDown, { signal, passive: true })
    document.addEventListener("pointerup", onUp, { signal })
    document.addEventListener("pointercancel", onUp, { signal })
    document.addEventListener("focusin", onFocusIn, { signal })
    document.addEventListener("focusout", onFocusOut, { signal })

    return () => {
        listening.abort()
        const touched = new Set([...floods.keys(), hovered, pressed].filter((button) => button !== null))
        touched.forEach((button) => {
            remove(button)
            delete button.dataset.hot
            gsap.killTweensOf(button)
            gsap.set(button, { clearProps: "transform" })
        })
    }
}
