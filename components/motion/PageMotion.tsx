"use client"

import { useEffect, useLayoutEffect } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLenis } from "lenis/react"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { watchButtons } from "./buttons"
import { watchReveals } from "./reveals"
import { watchDrifts, watchLit, watchStack } from "./scrubs"

// Longer than the hero's opening (app/globals.css, "Opening").
const OPENING_MS = 3000

// The page the visitor arrived on.
let arrivedOn: string | null = null

// A link's target can be in the middle of moving, and Lenis would aim for where it is instead
// of where it belongs. So for the moment of the click it's put in its place. This runs before
// Lenis hears of the click, and the next frame, before anything is painted, moves it back.
function steadyLinks() {
    const onClick = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href*='#']") : null
        let node = link && link.hash.length > 1 ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null
        const moved: [HTMLElement, string][] = []
        for (; node; node = node.parentElement) {
            if (!node.style.transform) continue
            moved.push([node, node.style.transform])
            node.style.transform = "none"
        }
        if (moved.length) requestAnimationFrame(() => moved.forEach(([element, transform]) => (element.style.transform = transform)))
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
}

// Runs the motion a public page asks for with data attributes, so that sections stay server
// components: data-reveal and data-reveal-each (reveals.ts), data-drift, data-lit and data-stack
// (scrubs.ts), data-button (buttons.ts). Goes after the page's content. With reduced motion
// or without JavaScript, the page is simply there.
export default function PageMotion() {
    const lenis = useLenis()

    // The hero's opening is for arriving at the site, not for coming back to the page.
    useLayoutEffect(() => {
        const finish = () => {
            document.documentElement.dataset.opened = ""
        }
        arrivedOn ??= window.location.pathname
        if (arrivedOn !== window.location.pathname) return finish()
        const timer = window.setTimeout(finish, OPENING_MS)
        return () => window.clearTimeout(timer)
    }, [])

    // Before paint, or what's about to wait would show first.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return
        const cleanups = [steadyLinks(), watchLit()]
        const context = gsap.context((self) => {
            watchDrifts()
            cleanups.push(watchReveals(self))
        })
        cleanups.push(() => context.revert())
        // Fingers scroll without waiting for scripts, so there the covered section would shake.
        if (window.matchMedia("(pointer: fine)").matches) cleanups.push(watchStack())

        const stop = () => cleanups.splice(0).forEach((cleanup) => cleanup())
        // Paper can't scroll, so nothing may still be waiting.
        window.addEventListener("beforeprint", stop)
        return () => {
            window.removeEventListener("beforeprint", stop)
            stop()
        }
    }, [])

    // Also with reduced motion, which gets the colours without the movement.
    useEffect(() => watchButtons({ still: prefersReducedMotion() }), [])

    // Told by Lenis directly, or whatever follows the scroll would be a frame late and tremble.
    useEffect(() => lenis?.on("scroll", ScrollTrigger.update), [lenis])

    return null
}
