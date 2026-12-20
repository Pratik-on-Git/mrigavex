"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { scramble } from "./scramble"

const TICK_MS = 45

type ScrambleTextProps = {
    text: string
    // "mount" plays when it appears. "view" plays when it's scrolled to, and not at all if it's
    // already on screen when the page loads, because readable text would turn to noise.
    trigger?: "mount" | "view"
    duration?: number
    className?: string
}

type Slot = { left: number; top: number; width: number; height: number }
type Frame = { slots: Slot[]; letters: (string | null)[] }

// Where the browser put each character. Laying the letters out again one by one would lose the
// kerning, which is enough to wrap a headline onto another line.
function measure(element: HTMLElement): Slot[] {
    const node = element.firstElementChild?.firstChild
    if (!(node instanceof Text)) return []
    const box = element.getBoundingClientRect()
    const range = document.createRange()
    let offset = 0
    return [...node.data].map((character) => {
        range.setStart(node, offset)
        offset += character.length
        range.setEnd(node, offset)
        const rect = range.getBoundingClientRect()
        return { left: rect.left - box.left, top: rect.top - box.top, width: rect.width, height: rect.height }
    })
}

// Text that starts as random letters and settles into the real words. The real text is always
// in the page, so it's what search engines and screen readers get, and it holds the space:
// the letters are drawn over it and nothing around them moves. Needs a solid text colour; it
// can't scramble text filled with a gradient.
export default function ScrambleText({ text, trigger = "view", duration = 900, className }: ScrambleTextProps) {
    const ref = useRef<HTMLSpanElement>(null)
    const [frame, setFrame] = useState<Frame | null>(null)

    // Before paint, so the real text doesn't flash first.
    useLayoutEffect(() => {
        const element = ref.current
        if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

        let timer = 0
        const play = () => {
            const start = performance.now()
            const slots = measure(element)
            setFrame({ slots, letters: scramble(text, 0) })
            timer = window.setInterval(() => {
                const progress = (performance.now() - start) / duration
                if (progress >= 1) window.clearInterval(timer)
                setFrame(progress >= 1 ? null : { slots, letters: scramble(text, progress) })
            }, TICK_MS)
        }

        if (trigger === "mount") {
            play()
            return () => window.clearInterval(timer)
        }

        let waiting = false
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    observer.disconnect()
                    // Measured again, in case the window was resized while it waited.
                    if (waiting) play()
                } else if (!waiting) {
                    waiting = true
                    setFrame({ slots: measure(element), letters: scramble(text, 0) })
                }
            },
            // A little way up the screen, so it's seen from the start.
            { rootMargin: "0px 0px -12% 0px" }
        )
        observer.observe(element)
        return () => {
            observer.disconnect()
            window.clearInterval(timer)
            setFrame(null)
        }
    }, [text, trigger, duration])

    return (
        <span ref={ref} className={cn("relative inline-block", className)}>
            <span className={frame ? "[-webkit-text-fill-color:transparent]" : undefined}>{text}</span>
            {frame && (
                <span aria-hidden className="pointer-events-none select-none">
                    {[...text].map((character, index) => {
                        const slot = frame.slots[index]
                        const letter = frame.letters[index]
                        if (!slot || !character.trim()) return null
                        return (
                            // Centred, because a stand-in can be wider than the letter it replaces.
                            <span key={index} data-scrambled={letter !== null || undefined} className="absolute flex justify-center whitespace-pre" style={{ ...slot, lineHeight: `${slot.height}px` }}>
                                {letter ?? character}
                            </span>
                        )
                    })}
                </span>
            )}
        </span>
    )
}
