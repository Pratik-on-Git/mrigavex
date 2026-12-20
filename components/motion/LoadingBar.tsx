"use client"

import { useLayoutEffect, useRef } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"

// A thin bar that pulses while something loads in the background.
export default function LoadingBar({ className }: { className?: string }) {
    const ref = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        if (prefersReducedMotion()) return
        const pulse = gsap.to(ref.current, { opacity: 0.5, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true })
        return () => {
            pulse.kill()
        }
    }, [])

    return <div ref={ref} aria-hidden className={cn("h-0.5 bg-foreground/60", className)} />
}
