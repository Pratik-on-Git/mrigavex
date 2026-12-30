"use client"

import { useLayoutEffect, useRef } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"

const DOT = 8
const OPEN_DOT = 50

// Both arrows are dark at rest and turn light on hover (the client's decision; the design had "next" always light).
const ARROW = "flex size-[54px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac bg-[#05093B] text-[#4B52EB] enabled:hover:bg-mx-mist enabled:hover:text-black disabled:cursor-default disabled:opacity-40"

function Chevron({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 8.48 14.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={cn("h-[14.5px] w-[8.48px]", className)}>
            <path d="M7.23 1.25 1.25 7.25l5.98 6" />
        </svg>
    )
}

type Props = {
    // What each dot shows, for screen readers.
    labels: string[]
    index: number
    loops?: boolean
    onPrevious: () => void
    onNext: () => void
    onSelect: (index: number) => void
    className?: string
}

// The arrows and dots under a carousel.
export default function CarouselControls({ labels, index, loops = false, onPrevious, onNext, onSelect, className }: Props) {
    const dotsRef = useRef<HTMLDivElement>(null)

    // The open dot is long. Skipped on the first run, where the classes already say so.
    const dotsDrawn = useRef(false)
    useLayoutEffect(() => {
        const dots = dotsRef.current?.children
        if (!dots) return
        gsap.to(dots, { width: (i: number) => (i === index ? OPEN_DOT : DOT), duration: dotsDrawn.current && !prefersReducedMotion() ? 0.6 : 0, ease: "expo.out", overwrite: true })
        dotsDrawn.current = true
    }, [index])

    return (
        <div data-reveal="rise" className={cn("flex justify-center md:justify-end gap-[11px] max-[379px]:gap-1.5", className)}>
            <button type="button" aria-label="Previous" disabled={!loops && index === 0} onClick={onPrevious} className={ARROW}>
                <Chevron />
            </button>
            <div ref={dotsRef} className="flex h-[54px] items-center gap-2 rounded-full bg-[#05093B] px-5 max-[379px]:gap-1 max-[379px]:px-3">
                {labels.map((label, i) => (
                    <button
                        key={label}
                        type="button"
                        aria-label={`Show ${label}`}
                        aria-current={i === index || undefined}
                        onClick={() => onSelect(i)}
                        // The dot is 8px; the pseudo-element makes the target taller and as wide as the gaps allow.
                        className={cn(
                            "relative h-2 cursor-pointer rounded-full transition-colors duration-500 before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                            i === index ? "w-[50px] bg-mx-mist" : "w-2 bg-[#4B52EB] hover:bg-mx-lilac",
                        )}
                    />
                ))}
            </div>
            <button type="button" aria-label="Next" disabled={!loops && index === labels.length - 1} onClick={onNext} className={ARROW}>
                <Chevron className="rotate-180" />
            </button>
        </div>
    )
}
