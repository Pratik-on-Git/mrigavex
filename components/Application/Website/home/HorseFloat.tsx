"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"

// All in percent of the horse's own size, except the tilt, which is in degrees.
// The ears have about 3% of room below the header, which limits how far it can rise.
const DRIFT = { x: 0.6, y: 0.7, tilt: 0.28 }
const POINTER = { x: 0.3, y: 0.2 }
// The mane is cropped along the picture's right edge, which must never come into view. So
// the horse is drawn this much larger, with the extra beyond the screen's edge. It has to
// stay above what the sideways drift, the pointer and the tilt (about 0.5%) add up to.
const MARGIN = 2.5
const LOOP_SECONDS = 7
const EASE_IN_SECONDS = 1.8
// How quickly it follows the pointer (per second).
const POINTER_SPEED = 3

// Floats the hero's horse as one piece, round a slow loop, so it never comes to rest the
// way a swing does at each end. It starts from exactly where the page places it, stops off
// screen, and doesn't move with reduced motion.
export default function HorseFloat({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const horse = ref.current
        const section = horse?.closest("section")
        if (!horse || !section || prefersReducedMotion()) return

        // On a slow connection the picture can arrive after the hero's opening. Then it fades in
        // instead of popping up.
        const images = [...horse.querySelectorAll("img")]
        let gone = false
        if (images.some((image) => !image.complete)) {
            gsap.set(horse, { opacity: 0 })
            Promise.allSettled(images.map((image) => image.decode())).then(() => {
                if (!gone) gsap.to(horse, { opacity: 1, duration: 1.2, ease: "power2.out", clearProps: "opacity" })
            })
        }

        let previous = 0
        let seconds = 0
        // From -1 to 1 across the section, both ways.
        const lean = { x: 0, y: 0 }
        const target = { x: 0, y: 0 }

        // Growing from the right edge and moving right by as much leaves the nose in place, and
        // growing from the height of the ears keeps them clear of the header.
        horse.style.transformOrigin = "100% 6%"
        const tick = () => {
            const now = performance.now()
            // Time off screen doesn't count, so it carries on from where it stopped.
            const elapsed = Math.min(Math.max(now - previous, 0), 100) / 1000
            previous = now
            seconds += elapsed
            const step = 1 - Math.exp(-elapsed * POINTER_SPEED)
            lean.x += (target.x - lean.x) * step
            lean.y += (target.y - lean.y) * step

            const progress = Math.min(seconds / EASE_IN_SECONDS, 1)
            const strength = progress * progress * (3 - 2 * progress)
            const turn = (seconds / LOOP_SECONDS) * Math.PI * 2
            const x = strength * (MARGIN + DRIFT.x * Math.cos(turn) + POINTER.x * lean.x)
            const y = strength * (DRIFT.y * Math.sin(turn) + POINTER.y * lean.y)
            // The nose dips as the horse sinks. The other way round they would cancel out.
            const tilt = -strength * DRIFT.tilt * Math.sin(turn - 0.5)
            const scale = 1 + (strength * MARGIN) / 100
            // Written directly, because gsap.set makes a tween and has the browser work out the
            // element's styles each time, which on every frame was the page's largest cost.
            horse.style.transform = `translate3d(${x.toFixed(4)}%, ${y.toFixed(4)}%, 0) rotate(${tilt.toFixed(4)}deg) scale(${scale.toFixed(5)})`
        }

        const visible = new IntersectionObserver(([entry]) => {
            gsap.ticker.remove(tick)
            if (!entry.isIntersecting) return
            previous = performance.now()
            gsap.ticker.add(tick)
        })
        visible.observe(section)

        // Touch has no hover, and following a finger would fight the scroll.
        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType === "touch") return
            const box = section.getBoundingClientRect()
            target.x = ((event.clientX - box.left) / box.width) * 2 - 1
            target.y = ((event.clientY - box.top) / box.height) * 2 - 1
        }
        const onPointerLeave = () => {
            target.x = 0
            target.y = 0
        }
        section.addEventListener("pointermove", onPointerMove, { passive: true })
        section.addEventListener("pointerleave", onPointerLeave)

        return () => {
            gone = true
            gsap.killTweensOf(horse)
            gsap.ticker.remove(tick)
            visible.disconnect()
            section.removeEventListener("pointermove", onPointerMove)
            section.removeEventListener("pointerleave", onPointerLeave)
            horse.style.opacity = horse.style.transform = horse.style.transformOrigin = ""
        }
    }, [])

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    )
}
