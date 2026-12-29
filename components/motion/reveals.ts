import { gsap } from "gsap"
import { splitLines, splitWords } from "./splitText"
import { whenEachSeen } from "./whenSeen"

// Seconds between neighbours that come into view together.
const STAGGER = 0.1

type Reveal = {
    // Sets the starting state, out of sight.
    wait: (element: HTMLElement) => (() => void) | void
    // Must end with nothing left on the element, so that the page rests exactly as designed.
    play: (element: HTMLElement, delay: number) => (() => void) | void
    // Both may return what's needed to get there early, besides stopping GSAP.
}

const hide = (element: HTMLElement) => void gsap.set(element, { opacity: 0 })
const show = (element: HTMLElement) => void gsap.set(element, { clearProps: "opacity" })

// Text rising out of a slot, line by line. It's split only while it moves: the lines depend on
// the width, and the page keeps its own markup the rest of the time.
const lines = (duration: number, ease = "expo.out"): Reveal => ({
    wait: hide,
    play: (element, delay) => {
        const { pieces, restore } = splitLines(element)
        show(element)
        gsap.from(pieces, { yPercent: 140, duration, delay, stagger: 0.08, ease, onComplete: restore })
        return restore
    },
})

// Something that fades in while it travels to its place.
const travel = (from: gsap.TweenVars, duration: number): Reveal => ({
    wait: (element) => void gsap.set(element, { ...from, opacity: 0 }),
    play: (element, delay) => {
        gsap.to(element, { x: 0, y: 0, opacity: 1, duration, delay, ease: "expo.out", clearProps: "transform,opacity" })
    },
})

// Which side of the element its rule is on.
const ruleColour = (element: HTMLElement) => {
    const style = getComputedStyle(element)
    return parseFloat(style.borderTopWidth) > 0 ? style.borderTopColor : style.borderBottomColor
}

function clearRule(element: HTMLElement) {
    element.style.removeProperty("--draw")
    element.style.borderImage = ""
}

// What `data-reveal` can say. Several can share an element, separated by spaces.
const REVEALS: Record<string, Reveal> = {
    lines: lines(1.2),
    // The leadership headline: one line is over quickly, the other keeps going.
    "lines-fast": lines(0.6, "power3.out"),
    "lines-slow": lines(2.2),
    rise: travel({ y: 40 }, 1.1),
    card: travel({ y: 110 }, 1.4),
    slide: travel({ x: 90 }, 1.4),

    // A border drawing itself from left to right.
    draw: {
        wait: (element) => {
            const colour = ruleColour(element)
            // Not through GSAP, which would put the variable's value in its place.
            element.style.setProperty("--draw", "0%")
            element.style.borderImage = `linear-gradient(90deg, ${colour} var(--draw), transparent var(--draw)) 1`
            return () => clearRule(element)
        },
        play: (element, delay) => {
            gsap.to(element, { "--draw": "100%", duration: 1.5, delay, ease: "expo.inOut", onComplete: () => clearRule(element) })
        },
    },

    // A blur that becomes sharp.
    focus: {
        wait: hide,
        play: (element, delay) => {
            gsap.fromTo(element, { opacity: 0, filter: "blur(22px)" }, { opacity: 1, filter: "blur(0px)", duration: 1.5, delay, ease: "power2.out", clearProps: "opacity,filter" })
        },
    },

    // One word, a pause, the next word.
    deliberate: {
        wait: hide,
        play: (element, delay) => {
            const { pieces, restore } = splitWords(element)
            show(element)
            gsap.from(pieces, { yPercent: 140, duration: 1.5, delay: delay + 0.35, stagger: 0.32, ease: "expo.inOut", onComplete: restore })
            return restore
        },
    },

    // A picture uncovered from the top down while it settles back: the top is what a phone
    // shows first. The element is the frame.
    uncover: {
        wait: hide,
        play: (element, delay) => {
            show(element)
            gsap.fromTo(
                element,
                { clipPath: "inset(0% 0% 100% 0% round 16px)" },
                { clipPath: "inset(0% 0% 0% 0% round 16px)", duration: 1.4, delay, ease: "expo.inOut", clearProps: "clipPath" }
            )
            gsap.from(element.children, { scale: 1.25, duration: 2, delay, ease: "expo.inOut", clearProps: "transform" })
        },
    },

    // "Expertise that connects": the link closes and the button comes out of it.
    connect: {
        wait: (element) => void gsap.set(element, { y: 40, opacity: 0 }),
        play: (element, delay) => {
            const strokes = [...element.querySelectorAll<SVGGeometryElement>("svg > *")]
            const button = element.querySelector("a")
            const timeline = gsap.timeline({ delay })
            timeline.to(element, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", clearProps: "transform,opacity" })
            timeline.fromTo(
                strokes,
                { strokeDasharray: (_, stroke) => stroke.getTotalLength() + 1, strokeDashoffset: (_, stroke) => stroke.getTotalLength() + 1, autoRound: false },
                { strokeDashoffset: 0, duration: 0.7, stagger: 0.15, ease: "power2.inOut", autoRound: false, immediateRender: true, clearProps: "strokeDasharray,strokeDashoffset" },
                0.35
            )
            timeline.fromTo(
                button,
                { clipPath: "inset(0% 100% 0% 0% round 28px)" },
                { clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1, ease: "expo.inOut", immediateRender: true, clearProps: "clipPath" },
                0.75
            )
        },
    },
}

// Pages visited before can still be in the document, hidden.
const isRendered = (element: HTMLElement) => element.getClientRects().length > 0

// Finds what the page has marked and plays each piece once, when it's scrolled to:
//   data-reveal="rise"        this element
//   data-reveal-each="rise"   each of its children
// What comes into view at the same moment goes one after another, in the page's order. Has to
// run inside a gsap.context, which puts the styles back if the page goes away halfway. Returns
// the rest of the cleanup.
export function watchReveals(context: gsap.Context) {
    const restores: (() => void)[] = []
    const keep = (restore: (() => void) | void) => void (restore && restores.push(restore))
    const found = new Map<HTMLElement, string[]>()
    const add = (element: Element, names: string) => {
        if (!(element instanceof HTMLElement) || !isRendered(element)) return
        found.set(element, [...(found.get(element) ?? []), ...names.split(" ")])
    }
    document.querySelectorAll<HTMLElement>("[data-reveal-each]").forEach((parent) => [...parent.children].forEach((child) => add(child, parent.dataset.revealEach!)))
    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => add(element, element.dataset.reveal!))

    let arrived: { element: HTMLElement; name: string }[] = []
    const flush = () => {
        const batch = arrived.sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        arrived = []
        const places = new Map<Element | null, Map<string, number>>()
        batch.forEach(({ element, name }) => {
            const group = element.closest("ul, ol, dl, h2") ?? element.parentElement
            const counts = places.get(group) ?? new Map<string, number>()
            const place = counts.get(name) ?? 0
            places.set(group, counts.set(name, place + 1))
            keep(REVEALS[name].play(element, place * STAGGER))
        })
    }

    const watches = [...found].map(([element, names]) => {
        const known = names.filter((name) => name in REVEALS)
        return {
            element,
            onWait: () => known.forEach((name) => keep(REVEALS[name].wait(element))),
            onSeen: () => {
                if (arrived.length === 0) gsap.delayedCall(0, () => context.add(flush))
                arrived.push(...known.map((name) => ({ element, name })))
            },
        }
    })
    whenEachSeen(watches)
    return () => restores.forEach((restore) => restore())
}
