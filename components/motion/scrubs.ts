import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"

gsap.registerPlugin(ScrollTrigger, SplitText)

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
// lit they stay lit. Text that's already on screen when the page loads is left alone.
export function watchLit(context: gsap.Context) {
    document.querySelectorAll<HTMLElement>("[data-lit]").forEach((element) => {
        if (!element.getClientRects().length || element.getBoundingClientRect().top < window.innerHeight) return
        const split = SplitText.create(element, { type: "words", aria: "none" })
        const tween = gsap.fromTo(
            split.words,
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
                    onLeave: () =>
                        gsap.delayedCall(0, () =>
                            context.add(() => {
                                tween.scrollTrigger?.kill()
                                tween.kill()
                                split.revert()
                            })
                        ),
                },
            }
        )
    })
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

        const clear = () => {
            under.style.transform = ""
            under.style.removeProperty("--dim")
            delete under.dataset.under
            section.style.borderRadius = ""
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
                const shift = Math.round(progress * LAG * window.innerHeight * devicePixelRatio) / devicePixelRatio
                under.dataset.under = ""
                under.style.transform = `translate3d(0, ${shift}px, 0)`
                under.style.setProperty("--dim", String(progress * DIM))
                // Never more than what's behind the corners.
                const corner = Math.min(CORNER * (1 - progress), shift)
                section.style.borderRadius = `${corner}px ${corner}px 0 0`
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
