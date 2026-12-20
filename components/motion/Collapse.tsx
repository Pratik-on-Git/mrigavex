"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"

// How long to keep a closed item in the list before removing it.
export const COLLAPSE_MS = 320
// A little shorter, so a slow frame can't leave the fold unfinished when the item goes.
const FOLD_SECONDS = 0.28

// Folds its content to nothing when `open` turns false, and back when it turns true. Padding
// goes on className, inside the fold, so it closes completely. Table rows can't change height
// themselves: give the cells no padding and put a Collapse in each.
export default function Collapse({ open, className, children }: { open: boolean; className?: string; children: ReactNode }) {
    const outerRef = useRef<HTMLDivElement>(null)
    const innerRef = useRef<HTMLDivElement>(null)
    const wasOpen = useRef(open)
    const tween = useRef<gsap.core.Tween | null>(null)

    useLayoutEffect(() => {
        const outer = outerRef.current
        const inner = innerRef.current
        if (!outer || !inner || wasOpen.current === open) return
        wasOpen.current = open
        if (prefersReducedMotion()) return

        // Measured because the open height is automatic. A fold that's interrupted turns back from
        // where it is.
        const full = inner.offsetHeight
        const interrupted = tween.current?.isActive()
        const height = interrupted ? outer.offsetHeight : open ? 0 : full
        const opacity = interrupted ? Number(getComputedStyle(outer).opacity) : open ? 0 : 1
        tween.current?.kill()
        tween.current = gsap.fromTo(
            outer,
            { height, opacity, overflow: "clip" },
            { height: open ? full : 0, opacity: open ? 1 : 0, duration: FOLD_SECONDS, ease: "power2.inOut", clearProps: "height,opacity,overflow" }
        )
    }, [open])

    return (
        <div ref={outerRef} inert={!open} className={open ? undefined : "h-0 overflow-clip"}>
            <div ref={innerRef} className={cn(className)}>
                {children}
            </div>
        </div>
    )
}
