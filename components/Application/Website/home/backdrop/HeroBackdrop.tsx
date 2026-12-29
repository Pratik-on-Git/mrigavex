"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"

const FADE_SECONDS = 0.8

// The hero's background, drawn entirely in code. The still picture (`children`) is in the
// page's HTML, so the colours are there on first paint, and it's all that visitors without
// JavaScript or WebGL2 get. The canvas fades in over it with the same colours, adds the grain,
// and drifts. With reduced motion it draws one still frame. Blocks marked data-hero-text stay
// readable: the drift never brings lighter colours behind them than the design has.
export default function HeroBackdrop({ children }: { children: ReactNode }) {
    const pictureRef = useRef<HTMLDivElement>(null)
    const hostRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const picture = pictureRef.current
        const host = hostRef.current
        const section = host?.closest("section")
        if (!picture || !host || !section) return

        let undo: (() => void) | undefined
        let isGone = false
        const start = async () => {
            // Loaded separately, so that the page doesn't wait for it to become usable.
            const [{ animateHero }, { COLOURS }, { toColumns }] = await Promise.all([import("./heroEngine"), import("./heroPicture"), import("./grid")])
            if (isGone) return

            const still = prefersReducedMotion()
            const canvas = document.createElement("canvas")
            canvas.className = "absolute inset-0 size-full opacity-0"
            host.append(canvas)
            const showStill = () => {
                gsap.killTweensOf(canvas)
                canvas.remove()
                picture.style.visibility = ""
            }
            const stop = animateHero(section, canvas, toColumns(COLOURS), {
                picture,
                texts: [...section.querySelectorAll<HTMLElement>("[data-hero-text]")],
                still,
                onFirstFrame: () => {
                    gsap.to(canvas, {
                        opacity: 1,
                        duration: still ? 0 : FADE_SECONDS,
                        ease: "power1.inOut",
                        // Nothing shows it any more, so the browser needn't paint it.
                        onComplete: () => void (picture.style.visibility = "hidden"),
                    })
                },
                onFail: showStill,
            })
            undo = () => {
                stop()
                showStill()
            }
        }
        // If this fails the still picture stays.
        start().catch(() => {})

        return () => {
            isGone = true
            undo?.()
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
                {children}
            </div>
            <div ref={hostRef} className="absolute inset-0" />
        </div>
    )
}
