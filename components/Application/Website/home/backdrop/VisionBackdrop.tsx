"use client"

import { useEffect, useRef } from "react"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { COLOURS } from "./colours"
import { animateBackdrop } from "./engine"
import GradientStill from "./GradientStill"
import { toColumns } from "./stage"

// The design's "Rectangle 30", in section units (its frame is 1340×1061): a layer
// rotated 90° that starts 463.5px above the section and reaches full strength 381px
// below it, so only the middle of the gradient shows. Its 50px blur is in the colours.
const SCRIM = "linear-gradient(180deg, rgba(0,6,39,0) -43.7%, rgba(0,2,28,0.76) 135.9%)"

const COLUMNS = toColumns(COLOURS)

// The Vision section's background, drawn entirely in code and filling it edge to edge.
// The SVG is in the page's HTML: the design on first paint, and what visitors keep if
// they prefer reduced motion, have no JavaScript or have no WebGL2. Near the viewport a
// canvas takes its place, starting from the same colours, and flows.
export default function VisionBackdrop() {
    const svgRef = useRef<SVGSVGElement>(null)
    const canvasRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const svg = svgRef.current
        const host = canvasRef.current
        const section = host?.closest("section")
        if (!svg || !host || !section || prefersReducedMotion()) return

        let undo: (() => void) | undefined
        const start = () => {
            const canvas = document.createElement("canvas")
            // Hidden until drawn, because an empty canvas would flash black.
            canvas.className = "invisible absolute inset-0 size-full"
            host.append(canvas)
            const showSvg = () => {
                canvas.remove()
                svg.style.visibility = ""
            }
            const stop = animateBackdrop(section, canvas, COLUMNS, {
                onFirstFrame: () => {
                    canvas.classList.remove("invisible")
                    svg.style.visibility = "hidden"
                },
                onContextLost: showSvg,
            })
            if (!stop) {
                showSvg()
                return
            }
            undo = () => {
                stop()
                showSvg()
            }
        }

        const nearby = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return
            nearby.disconnect()
            start()
        }, { rootMargin: "800px" })
        nearby.observe(host)

        return () => {
            nearby.disconnect()
            undo?.()
        }
    }, [])

    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <GradientStill ref={svgRef} id="vision" columns={COLUMNS} />
            <div ref={canvasRef} className="absolute inset-0" />
            <div className="absolute inset-0" style={{ background: SCRIM }} />
        </div>
    )
}
