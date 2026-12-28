"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import GradientStill from "./GradientStill"
import { animateHero } from "./heroEngine"
import { COLOURS } from "./heroPicture"
import { toColumns, toRgb } from "./stage"

const CONTROLS = toColumns(COLOURS)
// The still picture is only seen until the canvas is ready, and is part of the page's HTML,
// so it gets by with fewer colours.
const STILL = { columns: 40, rows: 24 }
const FADE_SECONDS = 0.8

// The spline's values at `count` evenly spaced points, from edge to edge.
function sample(line: number[][], count: number) {
    return Array.from({ length: count }, (_, i) => {
        const at = (i / (count - 1)) * (line.length - 1)
        const knot = Math.min(Math.floor(at), line.length - 2)
        const f = at - knot
        const weights = [(1 - f) ** 3, 3 * f ** 3 - 6 * f ** 2 + 4, -3 * f ** 3 + 3 * f ** 2 + 3 * f + 1, f ** 3]
        return [0, 1, 2].map((channel) => weights.reduce((sum, weight, j) => sum + (weight / 6) * line[Math.min(line.length - 1, Math.max(0, knot - 1 + j))][channel], 0))
    })
}

const ROWS_FIRST = CONTROLS.map((column) => sample(column.map(toRgb), STILL.rows))
const ACROSS = Array.from({ length: STILL.rows }, (_, y) => sample(ROWS_FIRST.map((column) => column[y]), STILL.columns))
const STILL_COLUMNS = Array.from({ length: STILL.columns }, (_, x) =>
    ACROSS.map((row) => `#${row[x].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`),
)

// The hero's background, drawn entirely in code. The SVG is in the page's HTML, so the
// colours are there on first paint, and it's all that visitors without JavaScript or WebGL2
// get. The canvas fades in over it with the same colours, adds the grain, and drifts. With
// reduced motion it draws one still frame. Blocks marked data-hero-text stay readable: the
// drift never brings lighter colours behind them than the design has. The canvas then takes
// over the images in data-hero-horse as well, so that the horse can move (heroHorse.ts).
export default function HeroBackdrop() {
    const pictureRef = useRef<HTMLDivElement>(null)
    const hostRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const picture = pictureRef.current
        const host = hostRef.current
        const section = host?.closest("section")
        if (!picture || !host || !section) return

        const still = prefersReducedMotion()
        const canvas = document.createElement("canvas")
        canvas.className = "absolute inset-0 size-full opacity-0"
        host.append(canvas)
        const images = [...section.querySelectorAll<HTMLImageElement>("[data-hero-horse] img")]
        const showImages = (visible: boolean) => images.forEach((image) => (image.style.visibility = visible ? "" : "hidden"))
        let faded = false
        const showStill = () => {
            gsap.killTweensOf(canvas)
            canvas.remove()
            picture.style.visibility = ""
            showImages(true)
        }
        const stop = animateHero(section, canvas, CONTROLS, {
            picture,
            texts: [...section.querySelectorAll<HTMLElement>("[data-hero-text]")],
            still,
            horse: { images, mayShow: () => faded, onShown: () => showImages(false) },
            onFirstFrame: () => {
                gsap.to(canvas, {
                    opacity: 1,
                    duration: still ? 0 : FADE_SECONDS,
                    ease: "power1.inOut",
                    // Nothing shows it any more, so the browser needn't paint it.
                    onComplete: () => {
                        picture.style.visibility = "hidden"
                        faded = true
                    },
                })
            },
            onFail: showStill,
        })
        return () => {
            stop()
            showStill()
        }
    }, [])

    return (
        <div aria-hidden className="@container-size pointer-events-none absolute inset-0 overflow-hidden">
            {/* The gradient stretches to the hero's shape. Phones keep the picture's proportions
                and zoom in, so that no pale edge sits behind text, and so do very short screens. */}
            <div
                ref={pictureRef}
                className="absolute top-1/2 left-1/2 aspect-[1340/750] w-[max(100cqw,178.67cqh)] -translate-1/2 scale-[1.7] md:aspect-auto md:size-full md:scale-100 md:[@media(max-height:500px)]:scale-[1.6]"
            >
                <GradientStill id="hero" columns={STILL_COLUMNS} />
            </div>
            <div ref={hostRef} className="absolute inset-0" />
        </div>
    )
}
