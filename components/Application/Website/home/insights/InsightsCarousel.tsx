"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import Lenis from "lenis"
import { ArrowUpRightIcon } from "lucide-react"
import IconSwap from "@/components/motion/IconSwap"
import type { InsightItem } from "@/lib/content/home"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"

// Below this many cards a loop would show the same card twice on one screen.
const LOOP_FROM = 4
// Copies have to fill the widest screens past the last real card.
const EXTRA_CARDS = 12
const SETTLE_MS = 120
const DOT = 8
const OPEN_DOT = 50

// Both arrows are dark at rest and turn light on hover (the client's decision; the design had "next" always light).
const ARROW = "flex size-[54px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac bg-[#05093B] text-[#4B52EB] enabled:hover:bg-mx-mist enabled:hover:text-black disabled:cursor-default disabled:opacity-40"

// The link in a card's bottom right corner, in the arrows' colours. Its pseudo-element covers
// the card, so the whole card can be clicked and hovered.
const CARD_LINK = "flex size-9 shrink-0 items-center justify-center rounded-full bg-[#05093B] text-[#4B52EB] transition-colors after:absolute after:inset-0 hover:bg-mx-mist hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac"

// Cards blur and fade out in the margins beside the column. Two blurs on each side, the
// stronger one further out, so it builds up instead of starting at once.
const EDGE_BLURS = [
    "left-0 backdrop-blur-[2px] [mask-image:linear-gradient(to_right,#000_60%,transparent)]",
    "left-0 backdrop-blur-[6px] [mask-image:linear-gradient(to_right,#000,transparent_70%)]",
    "right-0 backdrop-blur-[2px] [mask-image:linear-gradient(to_left,#000_60%,transparent)]",
    "right-0 backdrop-blur-[6px] [mask-image:linear-gradient(to_left,#000,transparent_70%)]",
]

function Chevron({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 8.48 14.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={cn("h-[14.5px] w-[8.48px]", className)}>
            <path d="M7.23 1.25 1.25 7.25l5.98 6" />
        </svg>
    )
}

// Drops a glide where it is. Stopping and starting is how Lenis does that.
function halt(lenis: Lenis) {
    lenis.stop()
    lenis.start()
}

// The cards left of the first fade in once the row moves.
function showLead(track: HTMLElement) {
    if (track.dataset.start === undefined) return
    delete track.dataset.start
    if (!prefersReducedMotion()) gsap.from(track.querySelectorAll("[data-lead]"), { opacity: 0, duration: 0.5, clearProps: "opacity" })
}

// A row of cards that scrolls natively, so swiping, trackpads and arrow keys just work,
// and runs the full width of the screen. With enough cards it loops: there are copies on
// both sides of the real ones, and once the row rests on a copy it's moved by whole sets
// back to the real ones, which looks the same.
export default function InsightsCarousel({ label, items }: { label: string; items: InsightItem[] }) {
    const trackRef = useRef<HTMLUListElement>(null)
    // Where a click is taking the row, so that quick clicks add up instead of each
    // starting from wherever the glide happens to be.
    const goalRef = useRef<{ card: number; left: number } | null>(null)
    const lenisRef = useRef<Lenis | null>(null)
    const dotsRef = useRef<HTMLDivElement>(null)
    const [index, setIndex] = useState(0)
    const [scrolls, setScrolls] = useState(true)

    const count = items.length
    const loops = count >= LOOP_FROM
    // The row rests on the second set, so there are always cards to its left as well.
    const home = loops ? count : 0
    const cards = loops ? Array.from({ length: count * (2 + Math.ceil(EXTRA_CARDS / count)) }, (_, i) => items[i % count]) : items

    // From one card's left edge to the next.
    const pitchOf = (track: HTMLElement) => {
        const [first, second] = track.children as unknown as HTMLElement[]
        return second ? second.offsetLeft - first.offsetLeft : track.clientWidth
    }

    // Snapping is off during a glide, or the browser would pull every step of it to a card.
    const glide = (track: HTMLElement, left: number) => {
        const lenis = lenisRef.current
        if (!lenis) return
        track.style.scrollSnapType = "none"
        halt(lenis) // so it starts from where the row is now, even after an instant jump
        lenis.scrollTo(left, {
            onComplete: () => {
                track.style.scrollSnapType = ""
            },
        })
    }

    // The open dot is long. Skipped on the first run, where the classes already say so.
    const dotsDrawn = useRef(false)
    useLayoutEffect(() => {
        const dots = dotsRef.current?.children
        if (!dots) return
        gsap.to(dots, { width: (i: number) => (i === index ? OPEN_DOT : DOT), duration: dotsDrawn.current && !prefersReducedMotion() ? 0.6 : 0, ease: "expo.out", overwrite: true })
        dotsDrawn.current = true
    }, [index, scrolls])

    // Moving to the second set doesn't show, because the sets are the same. Only the cards
    // before it would, in the left margin, so data-start hides them until the row moves:
    // the first view starts at the column, like the design.
    useLayoutEffect(() => {
        const track = trackRef.current
        if (!track || !home) return
        track.dataset.start = ""
        track.scrollTo({ left: pitchOf(track) * home, behavior: "instant" })
    }, [home])

    useEffect(() => {
        const track = trackRef.current
        if (!track) return
        let timer = 0
        let held = false
        // The row has its own Lenis for the arrows and dots. Wheels and fingers are left to the
        // browser, and to the page's Lenis.
        const lenis = new Lenis({ wrapper: track, content: track, orientation: "horizontal", virtualScroll: () => false, duration: 1, autoRaf: true })
        lenisRef.current = lenis

        // Once the row has been still for a moment. The scrollend event would be the obvious
        // signal, but the instant jumps in goTo fire it too, just as their glide starts.
        const settle = () => {
            if (held) return
            // Still on its way.
            if (lenis.isScrolling === "smooth") return waitForRest()
            goalRef.current = null
            // Someone stopped a glide and let go between cards, with snapping still off.
            if (track.style.scrollSnapType) {
                const pitch = pitchOf(track)
                glide(track, Math.min(Math.round(track.scrollLeft / pitch) * pitch, track.scrollWidth - track.clientWidth))
                return waitForRest()
            }
            const set = pitchOf(track) * count
            const sets = Math.floor((track.scrollLeft + 1) / set) - 1
            if (loops && sets !== 0) track.scrollTo({ left: track.scrollLeft - sets * set, behavior: "instant" })
        }
        const waitForRest = () => {
            window.clearTimeout(timer)
            timer = window.setTimeout(settle, SETTLE_MS)
        }
        const onScroll = () => {
            waitForRest()
            if (Math.abs(track.scrollLeft - pitchOf(track) * home) > 2) showLead(track)
            if (goalRef.current) return
            const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1
            setIndex(!loops && atEnd ? count - 1 : Math.round(track.scrollLeft / pitchOf(track)) % count)
        }
        // Someone who takes hold of the row mid-glide decides where it goes, and it isn't
        // moved back under a finger that's still on it.
        const onTakeover = (event: Event) => {
            goalRef.current = null
            halt(lenis)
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
            lenis.destroy()
            lenisRef.current = null
            track.style.scrollSnapType = ""
            track.removeEventListener("scroll", onScroll)
            takeovers.forEach((name) => track.removeEventListener(name, onTakeover))
            releases.forEach((name) => track.removeEventListener(name, onRelease))
        }
    }, [count, loops, home])

    const goTo = (next: (from: number) => number) => {
        const track = trackRef.current
        if (!track) return
        const pitch = pitchOf(track)
        const set = pitch * count
        let goal = next(goalRef.current?.card ?? Math.round(track.scrollLeft / pitch))

        // Keeps the glide among the copies, with cards on both sides of it: a whole set either
        // way looks the same.
        if (loops && goal < count) {
            goal += count
            track.scrollTo({ left: track.scrollLeft + set, behavior: "instant" })
        } else if (loops && track.scrollLeft >= set * 2 - 1) {
            goal -= count
            track.scrollTo({ left: track.scrollLeft - set, behavior: "instant" })
        }
        const last = loops ? Math.floor((track.scrollWidth - track.clientWidth + 1) / pitch) : count - 1
        goal = Math.max(0, Math.min(goal, last))

        const left = Math.min(goal * pitch, track.scrollWidth - track.clientWidth)
        setIndex(goal % count)
        if (Math.abs(left - track.scrollLeft) < 1) return
        goalRef.current = { card: goal, left }
        glide(track, left)
    }

    return (
        <div role="group" aria-roledescription="carousel" aria-label={label} className="@container">
            <div className="relative -mx-(--margin) [--margin:calc(50vw-50cqw)]">
                <ul
                    ref={trackRef}
                    data-reveal-each="slide"
                    tabIndex={0}
                    aria-label={label}
                    // The full width of the screen, with the column's margins as padding, so cards
                    // leave on the left the way they arrive on the right. The mask fades them out over
                    // those margins; no-clip keeps the focus outline, which is outside the box.
                    className="relative flex snap-x scroll-px-(--margin) px-(--margin) data-start:[&>[data-lead]]:opacity-0 snap-mandatory gap-[50px] overflow-x-auto overscroll-x-contain [mask-clip:no-clip] [mask-image:linear-gradient(to_right,transparent,#000_var(--margin),#000_calc(100%-var(--margin)),transparent)] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-mx-lilac [&::-webkit-scrollbar]:hidden"
                >
                    {cards.map((item, i) => (
                        <li key={i} aria-hidden={i < home || i >= home + count || undefined} data-lead={i < home || undefined} className="relative flex min-h-[236px] w-[300px] max-w-[100cqw] flex-none snap-start flex-col">
                            <p className="text-xs leading-[18px] tracking-[1.45px] text-mx-teal uppercase">{item.category}</p>
                            <h3 className="mt-[13px] text-2xl leading-[34px] font-medium tracking-[-0.6px] text-[#F7F7F7]">{item.title}</h3>
                            <p className="mt-[13px] leading-6 text-[#DCE1E7]">{item.summary}</p>
                            <div className="mt-auto flex items-end justify-between gap-4 pt-2.5">
                                <p className="text-xs leading-[18px] tracking-[1.1px] text-[#A3B2BD] uppercase">{item.meta}</p>
                                {item.href && (
                                    <a
                                        href={item.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`${item.title} (opens in a new tab)`}
                                        // The loop's copies can be clicked, but Tab only stops at the real cards.
                                        tabIndex={i < home || i >= home + count ? -1 : undefined}
                                        className={CARD_LINK}
                                    >
                                        <IconSwap icon={ArrowUpRightIcon} direction="up-right" className="size-4" strokeWidth={2.25} />
                                    </a>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
                {EDGE_BLURS.map((edge) => (
                    <div key={edge} aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-(--margin)", edge)} />
                ))}
            </div>

            {count > 1 && scrolls && (
                <div data-reveal="rise" className="mt-12 flex justify-end gap-[11px] max-[379px]:gap-1.5 md:mt-[75px]">
                    <button type="button" aria-label="Previous" disabled={!loops && index === 0} onClick={() => goTo((from) => from - 1)} className={ARROW}>
                        <Chevron />
                    </button>
                    <div ref={dotsRef} className="flex h-[54px] items-center gap-2 rounded-full bg-[#05093B] px-5 max-[379px]:gap-1 max-[379px]:px-3">
                        {items.map((item, i) => (
                            <button
                                key={item.title}
                                type="button"
                                aria-label={`Show ${item.title}`}
                                aria-current={i === index || undefined}
                                onClick={() => goTo((from) => from - (from % count) + i)}
                                // The dot is 8px; the pseudo-element makes the target taller and as wide as the gaps allow.
                                className={cn(
                                    "relative h-2 cursor-pointer rounded-full transition-colors duration-500 before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                                    i === index ? "w-[50px] bg-mx-mist" : "w-2 bg-[#4B52EB] hover:bg-mx-lilac",
                                )}
                            />
                        ))}
                    </div>
                    <button type="button" aria-label="Next" disabled={!loops && index === count - 1} onClick={() => goTo((from) => from + 1)} className={ARROW}>
                        <Chevron className="rotate-180" />
                    </button>
                </div>
            )}
        </div>
    )
}
