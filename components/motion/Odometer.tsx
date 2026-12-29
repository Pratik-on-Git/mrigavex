"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"
import { whenSeen } from "./whenSeen"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const STAGGER_MS = 50

// Whole numbers only. toLocaleString does the same, but the first use makes the browser load
// its language data, which held a phone up for 100ms.
const withCommas = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, ",")

type OdometerProps = {
    value: number
    // "mount" rolls up from 0 when it first appears. "view" waits until it's scrolled to.
    trigger?: "mount" | "view"
    duration?: number
    className?: string
}

// A number whose digits roll into place. Every digit is a strip of 0 to 9 behind a window one
// line tall, and GSAP moves the strip by way of --digit. It rolls when it first appears and
// between values after that. Without --digit the strip shows the real one, so the real number
// is in the page from the start, and it's what screen readers get.
export default function Odometer({ value, trigger = "mount", duration = 900, className }: OdometerProps) {
    const ref = useRef<HTMLSpanElement>(null)
    // Where each strip is, so a number that changes mid-roll carries on from there.
    const positions = useRef(new Map<HTMLElement, { digit: number }>())
    const [waiting, setWaiting] = useState(false)
    const text = withCommas(value)
    const characters = [...text]

    useEffect(() => {
        const element = ref.current
        if (trigger !== "view" || !element || prefersReducedMotion()) return
        const stop = whenSeen(element, { onWait: () => setWaiting(true), onSeen: () => setWaiting(false) })
        return () => {
            stop()
            setWaiting(false)
        }
    }, [trigger])

    // Before paint, so the number doesn't show first and then jump back to roll.
    useLayoutEffect(() => {
        const element = ref.current
        if (!element || prefersReducedMotion()) return
        const strips = [...element.querySelectorAll<HTMLElement>("[data-digit]")]
        const tweens = strips.map((strip, index) => {
            const digit = Number(strip.dataset.digit)
            const known = positions.current.get(strip)
            // New digits roll up from 0. One that waits to be seen shows the real number till then.
            const position = known ?? { digit: trigger === "mount" ? 0 : digit }
            positions.current.set(strip, position)
            const show = () => strip.style.setProperty("--digit", String(position.digit))
            // Waits at the far end of the strip, so every digit has some way to roll, even a 0.
            if (waiting) position.digit = digit < 5 ? 9 : 0
            show()
            if (waiting || position.digit === digit) return null
            return gsap.to(position, { digit, duration: duration / 1000, delay: ((strips.length - 1 - index) * STAGGER_MS) / 1000, ease: "expo.out", onUpdate: show })
        })
        return () => tweens.forEach((tween) => tween?.kill())
    }, [text, trigger, duration, waiting])

    return (
        <span ref={ref} className={cn("inline-flex", className)}>
            <span className="sr-only">{text}</span>
            {characters.map((character, index) => {
                // Counted from the right, so the units stay the units when the number gets longer.
                const place = characters.length - 1 - index
                const digit = DIGITS.indexOf(character)
                if (digit < 0) {
                    return (
                        <span key={place} aria-hidden>
                            {character}
                        </span>
                    )
                }
                return (
                    <span key={place} aria-hidden className="relative h-[1lh] overflow-y-clip select-none">
                        {/* Unseen, but gives the window the digit's own width, so the number takes
                            the same room as plain text. */}
                        <span className="invisible">{character}</span>
                        <span
                            data-digit={digit}
                            className="absolute top-0 left-1/2 w-max -translate-x-1/2 text-center"
                            style={{ transform: `translateY(calc(var(--digit, ${digit}) * -10%))` }}
                        >
                            {DIGITS.map((option) => (
                                <span key={option} className="block">
                                    {option}
                                </span>
                            ))}
                        </span>
                    </span>
                )
            })}
        </span>
    )
}
