"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { queueSetup } from "../setupQueue"

// The design's "Rectangle 30", in section units (its frame is 1340×1061): a layer
// rotated 90° that starts 463.5px above the section and reaches full strength 381px
// below it, so only the middle of the gradient shows. Its 50px blur is in the colours.
const SCRIM = "linear-gradient(180deg, rgba(0,6,39,0) -43.7%, rgba(0,2,28,0.76) 135.9%)"

// The Vision section's background, drawn entirely in code and filling it edge to edge.
// The still picture (`children`) is in the page's HTML: the design on first paint, and what
// visitors keep if they prefer reduced motion, have no JavaScript or have no WebGL2. Before
// it's scrolled to, a canvas takes its place, starting from the same colours, and flows.
export default function VisionBackdrop({ children }: { children: ReactNode }) {
    const stillRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const still = stillRef.current
        const host = canvasRef.current
        const section = host?.closest("section")
        if (!still || !host || !section) return

        return queueSetup(host, async (pause, signal) => {
            const [{ animateBackdrop }, { COLOURS }, { toColumns }] = await Promise.all([import("./engine"), import("./colours"), import("./grid")])
            await pause()
            if (signal.aborted) return

            const canvas = document.createElement("canvas")
            // Hidden until drawn, because an empty canvas would flash black.
            canvas.className = "invisible absolute inset-0 size-full"
            host.append(canvas)
            const showStill = () => {
                canvas.remove()
                still.style.visibility = ""
            }
            const stop = await animateBackdrop(section, canvas, toColumns(COLOURS), {
                signal,
                onFirstFrame: () => {
                    canvas.classList.remove("invisible")
                    still.style.visibility = "hidden"
                },
                onContextLost: showStill,
            })
            if (!stop) {
                showStill()
                return
            }
            return () => {
                stop()
                showStill()
            }
        })
    }, [])

    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div ref={stillRef} className="absolute inset-0 overflow-hidden">
                {children}
            </div>
            <div ref={canvasRef} className="absolute inset-0" />
            <div className="absolute inset-0" style={{ background: SCRIM }} />
        </div>
    )
}
