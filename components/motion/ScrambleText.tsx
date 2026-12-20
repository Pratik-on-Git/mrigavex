"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"
import { scramble } from "./scramble"
import { whenSeen } from "./whenSeen"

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
        if (!element || prefersReducedMotion()) return

        let tween: gsap.core.Tween | undefined
        const play = () => {
            const slots = measure(element)
            setFrame({ slots, letters: scramble(text, 0) })
            // In steps, because letters that changed on every frame would only be a blur.
            const state = { progress: 0 }
            let shown = 0
            tween = gsap.to(state, {
                progress: 1,
                duration: duration / 1000,
                ease: `steps(${Math.max(1, Math.round(duration / TICK_MS))})`,
                onUpdate: () => {
                    if (state.progress === shown) return
                    shown = state.progress
                    setFrame(shown >= 1 ? null : { slots, letters: scramble(text, shown) })
                },
            })
        }

        if (trigger === "mount") {
            play()
            return () => {
                tween?.kill()
            }
        }

        // Playing measures again, in case the window was resized while it waited.
        const stop = whenSeen(element, { onWait: () => setFrame({ slots: measure(element), letters: scramble(text, 0) }), onSeen: play })
        return () => {
            stop()
            tween?.kill()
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
