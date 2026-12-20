"use client"

import { ViewTransition } from "react"
import { gsap } from "gsap"
import { PAGE_BACK, PAGE_FORWARD } from "@/lib/pageTransitions"
import { prefersReducedMotion } from "@/lib/reducedMotion"

const PAGE_SECONDS = 0.85
const ARRIVE_DELAY = 0.3

// The browser holds pictures of the two pages in pseudo-elements, which GSAP can't select. Their
// keyframes are in app/globals.css, and GSAP takes hold of them here and moves them along, so it
// decides the timing. If this never ran they'd simply play by themselves, so the page can't get stuck.
function movePages() {
    const pages = document.getAnimations().filter((animation) => {
        const pseudo = (animation.effect as KeyframeEffect | null)?.pseudoElement
        return pseudo === "::view-transition-old(root)" || pseudo === "::view-transition-new(root)"
    })
    if (pages.length === 0) return
    pages.forEach((page) => page.pause())

    const full = Number(pages[0].effect?.getComputedTiming().duration)
    const state = { progress: 0 }
    gsap.to(state, {
        progress: 1,
        duration: PAGE_SECONDS,
        ease: "expo.inOut",
        onUpdate: () => pages.forEach((page) => (page.currentTime = state.progress * full)),
        onComplete: () => pages.forEach((page) => page.finish()),
    })
}

// The title and what follows it rise into place, one after another, while the page itself moves in.
// Arriving further down, at an #anchor, the title is off screen and nothing extra moves.
function arrive() {
    // A title made of separate lines (the hero's) moves line by line.
    const pieces = [...document.querySelectorAll("main h1, main h1 ~ *")].flatMap((element) =>
        element.matches("h1") && element.children.length > 1 ? [...element.children] : element
    )
    // Pages visited before can still be in the document, hidden, so they measure 0.
    const onScreen = pieces.filter((element) => {
        const { top, bottom, height } = element.getBoundingClientRect()
        return height > 0 && bottom > 0 && top < window.innerHeight
    })
    if (onScreen.length === 0) return
    gsap.from(onScreen, { y: 56, opacity: 0, duration: 0.9, delay: ARRIVE_DELAY, stagger: 0.08, ease: "expo.out", clearProps: "transform,opacity" })
}

function onEnter(types: string[]) {
    if (![...PAGE_FORWARD, ...PAGE_BACK].some((type) => types.includes(type)) || prefersReducedMotion()) return
    movePages()
    arrive()
}

// Put this next to a page's content, not around it. React starts a view transition when it
// mounts, and because the content changes outside it, the browser animates the whole screen
// (the CSS's "root"). Wrapping the content would animate the page at its full height instead,
// thousands of pixels, with the footer left out.
// It's fixed so that it's always on screen, or React wouldn't call onEnter.
export default function PageTransition() {
    return (
        <ViewTransition default="none" enter="page-marker" exit="page-marker" onEnter={(_, types) => onEnter(types)}>
            <div aria-hidden className="pointer-events-none fixed top-0 left-0 size-px" />
        </ViewTransition>
    )
}
