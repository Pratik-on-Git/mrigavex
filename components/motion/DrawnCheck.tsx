"use client"

import { useLayoutEffect, useRef } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"

// A tick in a circle that draws itself once, when it appears: the circle closes, then the tick
// follows. The shapes are lucide's CircleCheck, so it ends up looking like the other icons.
// Both lines are fully drawn without the animation, which is what reduced motion gets.
export default function DrawnCheck({ className }: { className?: string }) {
    const ref = useRef<SVGSVGElement>(null)

    useLayoutEffect(() => {
        if (!ref.current || prefersReducedMotion()) return
        const [circle, tick] = ref.current.children
        // The dashes exist only while it draws. The extra 0.1 hides the round cap before it starts.
        // GSAP rounds lengths to whole pixels unless told not to, and the whole line is 1 long.
        const hidden = { strokeDasharray: "1 2", strokeDashoffset: 1.1, autoRound: false }
        const drawn = { strokeDashoffset: 0, autoRound: false, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }
        const timeline = gsap
            .timeline()
            .fromTo(circle, hidden, { ...drawn, duration: 0.5 })
            .fromTo(tick, hidden, { ...drawn, duration: 0.3, immediateRender: true }, 0.45)
        return () => {
            timeline.revert()
        }
    }, [])

    return (
        <svg ref={ref} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-6", className)}>
            {/* Starts at the top instead of on the right. */}
            <circle cx="12" cy="12" r="10" pathLength={1} transform="rotate(-90 12 12)" />
            <path d="m9 12 2 2 4-4" pathLength={1} />
        </svg>
    )
}
