"use client"

import { useEffect, useRef, useState } from "react"
import type { InsightItem } from "@/lib/content/home"
import { cn } from "@/lib/utils"

// Below this many cards a loop would show the same card twice on one screen.
const LOOP_FROM = 4
// Copies have to fill the widest screens past the last real card.
const EXTRA_CARDS = 12
const SETTLE_MS = 120

const ARROW = "flex size-[54px] cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac disabled:cursor-default disabled:opacity-40"

function Chevron({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 8.48 14.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={cn("h-[14.5px] w-[8.48px]", className)}>
            <path d="M7.23 1.25 1.25 7.25l5.98 6" />
        </svg>
    )
}

// A row of cards that scrolls natively, so swiping, trackpads and arrow keys just work,
// and bleeds off the right of the screen. With enough cards it loops: copies follow the
// real ones, and once the row rests on a copy it's moved back by exactly one set, which
// looks the same.
export default function InsightsCarousel({ label, items }: { label: string; items: InsightItem[] }) {
    const trackRef = useRef<HTMLUListElement>(null)
    // Where a click is taking the row, so that quick clicks add up instead of each
    // starting from wherever the glide happens to be.
    const goalRef = useRef<{ card: number; left: number } | null>(null)
    const [index, setIndex] = useState(0)
    const [scrolls, setScrolls] = useState(true)

    const count = items.length
    const loops = count >= LOOP_FROM
    const cards = loops ? Array.from({ length: count * (1 + Math.ceil(EXTRA_CARDS / count)) }, (_, i) => items[i % count]) : items

    // From one card's left edge to the next.
    const pitchOf = (track: HTMLElement) => {
        const [first, second] = track.children as unknown as HTMLElement[]
        return second ? second.offsetLeft - first.offsetLeft : track.clientWidth
    }

    useEffect(() => {
        const track = trackRef.current
        if (!track) return
        let timer = 0
        let held = false

        // Once the row has been still for a moment. The scrollend event would be the obvious
        // signal, but the instant jumps in goTo fire it too, just as their glide starts.
        const settle = () => {
            if (held) return
            // Still on its way, after a frame that took too long.
            if (goalRef.current && Math.abs(track.scrollLeft - goalRef.current.left) > 2) return waitForRest()
            goalRef.current = null
            const set = pitchOf(track) * count
            const sets = Math.floor((track.scrollLeft + 1) / set)
            if (loops && sets > 0) track.scrollTo({ left: track.scrollLeft - sets * set, behavior: "instant" })
        }
        const waitForRest = () => {
            window.clearTimeout(timer)
            timer = window.setTimeout(settle, SETTLE_MS)
        }
        const onScroll = () => {
            waitForRest()
            if (goalRef.current) return
            const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1
            setIndex(!loops && atEnd ? count - 1 : Math.round(track.scrollLeft / pitchOf(track)) % count)
        }
        // Someone who takes hold of the row mid-glide decides where it goes, and it isn't
        // moved back under a finger that's still on it.
        const onTakeover = (event: Event) => {
            goalRef.current = null
            if (event.type === "touchstart") held = true
        }
        const onRelease = () => {
            held = false
            waitForRest()
        }
        const takeovers = ["touchstart", "wheel", "keydown"]
        const releases = ["touchend", "touchcancel"]
        const resize = new ResizeObserver(() => {
            goalRef.current = null
            setScrolls(track.scrollWidth > track.clientWidth + 1)
        })

        resize.observe(track)
        track.addEventListener("scroll", onScroll, { passive: true })
        takeovers.forEach((name) => track.addEventListener(name, onTakeover, { passive: true }))
        releases.forEach((name) => track.addEventListener(name, onRelease))
        return () => {
            window.clearTimeout(timer)
            resize.disconnect()
            track.removeEventListener("scroll", onScroll)
            takeovers.forEach((name) => track.removeEventListener(name, onTakeover))
            releases.forEach((name) => track.removeEventListener(name, onRelease))
        }
    }, [count, loops])

    const goTo = (next: (from: number) => number) => {
        const track = trackRef.current
        if (!track) return
        const pitch = pitchOf(track)
        const set = pitch * count
        let goal = next(goalRef.current?.card ?? Math.round(track.scrollLeft / pitch))

        // Keeps the glide within the copies: a whole set either way looks the same.
        if (loops && goal < 0) {
            goal += count
            track.scrollTo({ left: track.scrollLeft + set, behavior: "instant" })
        } else if (loops && goal >= count && track.scrollLeft >= set) {
            goal -= count
            track.scrollTo({ left: track.scrollLeft - set, behavior: "instant" })
        }
        const last = loops ? Math.floor((track.scrollWidth - track.clientWidth + 1) / pitch) : count - 1
        goal = Math.max(0, Math.min(goal, last))

        // The row is its own scroller, so this doesn't involve Lenis, which has the page.
        const left = Math.min(goal * pitch, track.scrollWidth - track.clientWidth)
        setIndex(goal % count)
        if (Math.abs(left - track.scrollLeft) < 1) return
        goalRef.current = { card: goal, left }
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        track.scrollTo({ left, behavior: still ? "instant" : "smooth" })
    }

    return (
        <div role="group" aria-roledescription="carousel" aria-label={label}>
            <ul
                ref={trackRef}
                tabIndex={0}
                aria-label={label}
                // Out to the screen's right edge, whatever the column's margin is.
                className="relative mr-[calc(50%-50vw)] flex snap-x snap-mandatory gap-[50px] overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-mx-lilac [&::-webkit-scrollbar]:hidden"
            >
                {cards.map((item, i) => (
                    <li key={i} aria-hidden={i >= count || undefined} className="flex min-h-[236px] w-[300px] max-w-[calc(100vw-40px)] flex-none snap-start flex-col">
                        <p className="text-xs leading-[18px] tracking-[1.45px] text-mx-teal uppercase">{item.category}</p>
                        <h3 className="mt-[13px] text-2xl leading-[34px] font-medium tracking-[-0.6px] text-[#F7F7F7]">{item.title}</h3>
                        <p className="mt-[13px] leading-6 text-[#DCE1E7]">{item.summary}</p>
                        <p className="mt-auto pt-2.5 text-xs leading-[18px] tracking-[1.1px] text-[#A3B2BD] uppercase">{item.meta}</p>
                    </li>
                ))}
            </ul>

            {count > 1 && scrolls && (
                <div className="mt-12 flex justify-end gap-[11px] md:mt-[75px]">
                    <button type="button" aria-label="Previous" disabled={!loops && index === 0} onClick={() => goTo((from) => from - 1)} className={cn(ARROW, "bg-[#05093B] text-[#4B52EB] enabled:hover:bg-[#13127F] enabled:hover:text-mx-mist")}>
                        <Chevron />
                    </button>
                    <div className="flex h-[54px] items-center gap-2 rounded-full bg-[#05093B] px-5">
                        {items.map((item, i) => (
                            <button
                                key={item.title}
                                type="button"
                                aria-label={`Show ${item.title}`}
                                aria-current={i === index || undefined}
                                onClick={() => goTo(() => i)}
                                // The dot is 8px; the pseudo-element makes the target taller and as wide as the gaps allow.
                                className={cn(
                                    "relative h-2 cursor-pointer rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                                    i === index ? "w-[50px] bg-mx-mist" : "w-2 bg-[#4B52EB] hover:bg-mx-lilac",
                                )}
                            />
                        ))}
                    </div>
                    <button type="button" aria-label="Next" disabled={!loops && index === count - 1} onClick={() => goTo((from) => from + 1)} className={cn(ARROW, "bg-mx-mist text-black enabled:hover:bg-white")}>
                        <Chevron className="rotate-180" />
                    </button>
                </div>
            )}
        </div>
    )
}
