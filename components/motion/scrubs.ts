import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { wrapWords } from "./splitText"

gsap.registerPlugin(ScrollTrigger)

// Motion tied to the scroll itself, forwards and backwards.

// How far a covered section falls behind the scroll, as a share of the screen's height.
const LAG = 0.28
const CORNER = 44
const DIM = 0.5
const HEADER = 72

const DRIFTS: Record<string, { from: gsap.TweenVars; to: gsap.TweenVars; start: string; end: string }> = {
    // The hero's horse stays behind as the page leaves. Only ever downwards: its mane is cut
    // along the right edge, and its ears have no room to rise.
    horse: { from: { yPercent: 0 }, to: { yPercent: 16 }, start: "top 72px", end: "bottom 72px" },
    // The giant logo slides past. Halfway it's exactly where the design has it.
    logo: { from: { xPercent: 5 }, to: { xPercent: -5 }, start: "top bottom", end: "bottom top" },
}

// data-drift="…" moves an element while its section passes.
export function watchDrifts() {
    document.querySelectorAll<HTMLElement>("[data-drift]").forEach((element) => {
        const drift = DRIFTS[element.dataset.drift!]
        const section = element.closest("section")
        if (!drift || !section?.getClientRects().length) return
        gsap.fromTo(element, drift.from, { ...drift.to, ease: "none", scrollTrigger: { trigger: section, start: drift.start, end: drift.end, scrub: true } })
    })
}

// data-lit: the words light up one by one as the text is read down the screen. Once all are
// lit they stay lit. Text that's already on screen when the page loads is left alone. Returns
// the cleanup.
export function watchLit() {
    const cleanups = [...document.querySelectorAll<HTMLElement>("[data-lit]")].map((element) => {
        if (!element.getClientRects().length || element.getBoundingClientRect().top < window.innerHeight) return () => {}
        const { pieces, restore } = wrapWords(element)
        const tween = gsap.fromTo(
            pieces,
            { opacity: 0.16 },
            {
                opacity: 1,
                stagger: 0.12,
                ease: "none",
                scrollTrigger: {
                    trigger: element,
                    start: "top 88%",
                    end: "top 48%",
                    scrub: true,
                    // Later, because a trigger can't be removed while it's reporting.
                    onLeave: () => gsap.delayedCall(0, stop),
                },
            }
        )
        const stop = () => {
            tween.scrollTrigger?.kill()
            tween.kill()
            restore()
        }
        return stop
    })
    return () => cleanups.forEach((cleanup) => cleanup())
}

// data-stack: the section slides over the one before it, the way pages do when they change
// (PageTransition). The covered one falls behind and dims, and the new one has round corners
// until it reaches the header. Nothing is pinned, so the page keeps its height, and at rest
// both sections are as designed. It doesn't shrink like a page does, because scaling would
// blur the card graphics, which are drawn to whole pixels; that's also why the shift is rounded.
// The styles are in app/globals.css. Returns the cleanup.
export function watchStack() {
    const cleanups = [...document.querySelectorAll<HTMLElement>("[data-stack]")].map((section) => {
        const under = section.previousElementSibling
        if (!(under instanceof HTMLElement) || !section.getClientRects().length) return () => {}

        // An element of its own, because its opacity costs nothing to change. A variable on the
        // section would have the browser restyle everything in it on every frame.
        const shade = document.createElement("div")
        shade.className = "stack-shade"
        let corner = 0
        const round = (size: number) => {
            if (size === corner) return
            corner = size
            section.style.borderRadius = size ? `${size}px ${size}px 0 0` : ""
        }
        const clear = () => {
            under.style.transform = ""
            under.style.willChange = ""
            shade.remove()
            round(0)
        }
        const trigger = ScrollTrigger.create({
            trigger: section,
            // A section shorter than the screen waits until its own top has gone under the
            // header, or it would come away from the section above it.
            start: () => `top ${Math.min(window.innerHeight, under.offsetHeight + HEADER)}px`,
            end: `top ${HEADER}px`,
            invalidateOnRefresh: true,
            onUpdate: ({ progress }) => {
                // Out of sight by the end, so it goes back to its place for links and the menu.
                if (progress === 0 || progress === 1) return clear()
                // Slow to build up, so that what's still being read stays put and bright.
                const covered = progress * progress
                const shift = Math.round(covered * LAG * window.innerHeight * devicePixelRatio) / devicePixelRatio
                if (!shade.isConnected) under.append(shade)
                under.style.willChange = "transform"
                under.style.transform = `translate3d(0, ${shift}px, 0)`
                shade.style.opacity = String(covered * DIM)
                // Never more than what's behind the corners. In whole pixels, because each new
                // size repaints the section.
                round(Math.round(Math.min(CORNER * (1 - progress), shift)))
            },
            onLeave: clear,
            onLeaveBack: clear,
        })
        return () => {
            trigger.kill()
            clear()
        }
    })
    return () => cleanups.forEach((cleanup) => cleanup())
}
