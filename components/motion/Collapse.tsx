"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { cn } from "@/lib/utils"

// How long to keep a closed item in the list before removing it.
export const COLLAPSE_MS = 320

// Folds its content to nothing when `open` turns false, and back when it turns true. Padding
// goes on className, inside the fold, so it closes completely. Table rows can't change height
// themselves: give the cells no padding and put a Collapse in each.
export default function Collapse({ open, className, children }: { open: boolean; className?: string; children: ReactNode }) {
    const outerRef = useRef<HTMLDivElement>(null)
    const innerRef = useRef<HTMLDivElement>(null)
    const wasOpen = useRef(open)
    const animation = useRef<Animation | null>(null)

    useLayoutEffect(() => {
        const outer = outerRef.current
        const inner = innerRef.current
        if (!outer || !inner || wasOpen.current === open) return
        wasOpen.current = open
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

        // Measured because CSS can't animate from an automatic height in every browser.
        const full = inner.offsetHeight
        const interrupted = animation.current?.playState === "running"
        const from = interrupted ? outer.offsetHeight : open ? 0 : full
        const opacity = interrupted ? getComputedStyle(outer).opacity : open ? 0 : 1
        animation.current?.cancel()
        animation.current = outer.animate(
            [
                { height: `${from}px`, opacity, overflow: "clip" },
                { height: `${open ? full : 0}px`, opacity: open ? 1 : 0, overflow: "clip" },
            ],
            { duration: COLLAPSE_MS, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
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
