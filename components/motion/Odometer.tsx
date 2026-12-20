"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const STAGGER_MS = 50

type OdometerProps = {
    value: number
    // "mount" rolls up from 0 when it first appears. "view" waits until it's scrolled to.
    trigger?: "mount" | "view"
    duration?: number
    className?: string
}

// A number whose digits roll into place. Every digit is a strip of 0 to 9 behind a window one
// line tall, moved by a CSS transition. It rolls when it first appears (@starting-style; older
// browsers just show the number) and between values after that. The real number is in the
// page from the start, and it's what screen readers get.
export default function Odometer({ value, trigger = "mount", duration = 900, className }: OdometerProps) {
    const ref = useRef<HTMLSpanElement>(null)
    const [waiting, setWaiting] = useState(false)
    const text = value.toLocaleString("en-GB")
    const characters = [...text]

    useEffect(() => {
        const element = ref.current
        if (trigger !== "view" || !element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                setWaiting(!entry.isIntersecting)
                if (entry.isIntersecting) observer.disconnect()
            },
            // A little way up the screen, so it's seen from the start.
            { rootMargin: "0px 0px -12% 0px" }
        )
        observer.observe(element)
        return () => {
            observer.disconnect()
            setWaiting(false)
        }
    }, [trigger])

    return (
        <span ref={ref} className={cn("inline-flex tabular-nums", className)}>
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
                // Waits at the far end of the strip, so every digit has some way to roll, even a 0.
                const shown = waiting ? (digit < 5 ? 9 : 0) : digit
                return (
                    <span key={place} aria-hidden className="h-[1lh] overflow-clip select-none">
                        <span
                            className={cn("block ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:transform-none!", waiting ? "transition-none" : "transition-transform")}
                            style={{ transform: `translateY(${shown * -10}%)`, transitionDuration: `${duration}ms`, transitionDelay: `${place * STAGGER_MS}ms` }}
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
