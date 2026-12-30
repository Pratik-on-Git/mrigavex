"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Lenis from "lenis"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"
import CarouselControls from "./CarouselControls"

type Props = {
    as?: "ul" | "ol"
    // The name of each card, in order.
    labels: string[]
    reveal: string
    className?: string
    // The list from md up, where it isn't a carousel.
    listClassName: string
    children: ReactNode
}

// A list of cards that is a swipeable row on phones and whatever `listClassName` says from
// md up. The row scrolls natively with scroll snap and runs to the edges of the screen,
// with the next card showing. It doesn't loop, unlike Insights: a copy of a card would be
// a second particle graphic.
export default function CardCarousel({ as: List = "ul", labels, reveal, className, listClassName, children }: Props) {
    const trackRef = useRef<HTMLUListElement & HTMLOListElement>(null)
    const goToRef = useRef<(card: number) => void>(() => {})
    const [index, setIndex] = useState(0)

    useEffect(() => {
        const track = trackRef.current
        if (!track) return
        // Made on the first glide, so wider screens never have one.
        let lenis: Lenis | null = null

        const cards = () => [...track.children] as HTMLElement[]
        const leftOf = (card: HTMLElement) => Math.min(card.offsetLeft - cards()[0].offsetLeft, track.scrollWidth - track.clientWidth)

        const goTo = (next: number) => {
            const card = cards()[next]
            if (!card || track.scrollWidth <= track.clientWidth) return
            setIndex(next)
            lenis ??= new Lenis({ wrapper: track, content: track, orientation: "horizontal", virtualScroll: () => false, duration: 1, autoRaf: true })
            // Snapping is off during a glide, or the browser would pull every step of it to a card.
            track.style.scrollSnapType = "none"
            // So it starts from where the row is now, even after a swipe.
            lenis.stop()
            lenis.start()
            lenis.scrollTo(leftOf(card), {
                immediate: prefersReducedMotion(),
                onComplete: () => {
                    track.style.scrollSnapType = ""
                },
            })
        }
        goToRef.current = goTo

        const onScroll = () => {
            // A glide has already said where it's going.
            if (lenis?.isScrolling === "smooth") return
            const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1
            const distances = cards().map((card) => Math.abs(leftOf(card) - track.scrollLeft))
            setIndex(atEnd ? distances.length - 1 : distances.indexOf(Math.min(...distances)))
        }
        // Someone who takes hold of the row mid-glide decides where it goes.
        const onTouch = () => {
            lenis?.stop()
            lenis?.start()
            track.style.scrollSnapType = ""
        }
        // A link to one of the cards only scrolls the page, so the row has to bring the card in.
        const onLink = (event: MouseEvent) => {
            const link = (event.target as Element).closest?.("a[href*='#']")
            if (!(link instanceof HTMLAnchorElement) || !link.hash) return
            const next = cards().findIndex((card) => `#${card.id}` === link.hash)
            if (next >= 0) goTo(next)
        }

        track.addEventListener("scroll", onScroll, { passive: true })
        track.addEventListener("touchstart", onTouch, { passive: true })
        document.addEventListener("click", onLink)
        return () => {
            lenis?.destroy()
            track.style.scrollSnapType = ""
            track.removeEventListener("scroll", onScroll)
            track.removeEventListener("touchstart", onTouch)
            document.removeEventListener("click", onLink)
        }
    }, [])

    return (
        <div className={className}>
            <List
                ref={trackRef}
                data-reveal-each={reveal}
                // Hidden overflow downwards, or a card still rising into place would scroll the row.
                className={cn(
                    "max-md:relative max-md:-mx-5 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-5 max-md:gap-3 max-md:overflow-x-auto max-md:overflow-y-hidden max-md:overscroll-x-contain max-md:px-5 max-md:[scrollbar-width:none] max-md:*:w-[85%] max-md:*:flex-none max-md:*:snap-start max-md:[&::-webkit-scrollbar]:hidden",
                    listClassName,
                )}
            >
                {children}
            </List>
            <CarouselControls
                labels={labels}
                index={index}
                onPrevious={() => goToRef.current(index - 1)}
                onNext={() => goToRef.current(index + 1)}
                onSelect={(next) => goToRef.current(next)}
                className="mt-8 md:hidden"
            />
        </div>
    )
}
