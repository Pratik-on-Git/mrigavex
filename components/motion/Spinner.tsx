"use client"

import { useLayoutEffect, useRef } from "react"
import { gsap } from "gsap"
import { Loader2Icon } from "lucide-react"
import { prefersReducedMotion } from "@/lib/reducedMotion"

// Something is loading. Place it with the wrapper's className and size it like any icon.
export default function Spinner({ className }: { className?: string }) {
    const ref = useRef<SVGSVGElement>(null)

    useLayoutEffect(() => {
        if (prefersReducedMotion()) return
        const spin = gsap.to(ref.current, { rotation: 360, duration: 1, ease: "none", repeat: -1 })
        return () => {
            spin.kill()
        }
    }, [])

    return <Loader2Icon ref={ref} className={className} aria-hidden />
}
