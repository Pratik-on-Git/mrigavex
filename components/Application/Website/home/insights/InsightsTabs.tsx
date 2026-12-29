"use client"

import { useEffect, useLayoutEffect, useEffectEvent, useRef, useState, type ReactNode } from "react"
import { Tabs } from "@base-ui/react/tabs"
import { gsap } from "gsap"
import type { HOME_CONTENT } from "@/lib/content/home"
import { prefersReducedMotion } from "@/lib/reducedMotion"
import { cn } from "@/lib/utils"
import InsightsCarousel from "./InsightsCarousel"

// What a newly opened tab shows, rising into place. Not on page load, when it's already there.
function Reveal({ animate, children }: { animate: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null)
    const animateOnMount = useRef(animate)

    useLayoutEffect(() => {
        if (!animateOnMount.current || prefersReducedMotion()) return
        const tween = gsap.from(ref.current, { y: 24, opacity: 0, duration: 0.7, ease: "expo.out", clearProps: "transform,opacity" })
        return () => {
            tween.revert()
        }
    }, [])

    return <div ref={ref}>{children}</div>
}

// Links to a tab ("/#events", in the header) open it; the browser or Lenis does the scrolling.
// Clicks are followed as well as the address, because clicking a link to the address you're
// already on changes nothing in it, and the visitor may have switched tabs since.
function useTabLinks(ids: string[], onLink: (id: string, clicked: boolean) => void) {
    const follow = useEffectEvent((hash: string, clicked: boolean) => {
        const id = hash.slice(1)
        if (ids.includes(id)) onLink(id, clicked)
    })

    useEffect(() => {
        const onAddress = () => follow(window.location.hash, false)
        const onClick = (event: MouseEvent) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href*='#']") : null
            if (link) follow(link.hash, true)
        }
        onAddress()
        window.addEventListener("hashchange", onAddress)
        document.addEventListener("click", onClick)
        return () => {
            window.removeEventListener("hashchange", onAddress)
            document.removeEventListener("click", onClick)
        }
    }, [])
}

// The heading, the Blogs / Events switch, and the chosen tab's cards. The small label
// above the heading names the open tab.
export default function InsightsTabs({ content }: { content: typeof HOME_CONTENT.insights }) {
    const { tabs, title, intro } = content
    const [open, setOpen] = useState(tabs[0].id)
    const [switched, setSwitched] = useState(false)
    const pillRef = useRef<HTMLSpanElement>(null)
    const index = tabs.findIndex((tab) => tab.id === open)

    useTabLinks(
        tabs.map((tab) => tab.id),
        (id, clicked) => {
            if (clicked && id !== open) setSwitched(true)
            setOpen(id)
        },
    )

    // The tabs are equal columns, so the pill moves by whole widths of itself.
    useLayoutEffect(() => {
        gsap.to(pillRef.current, { xPercent: index * 100, duration: prefersReducedMotion() ? 0 : 0.6, ease: "expo.out", overwrite: true })
    }, [index])

    return (
        <Tabs.Root value={open} onValueChange={(value) => {
                setOpen(value)
                setSwitched(true)
            }}>
            {/* What links to a tab scroll to: the top of the section. The open tab's covers the
                section, which is how the header knows which of its links to light up. */}
            {tabs.map((tab) => (
                <span key={tab.id} id={tab.id} aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0", tab.id === open && "bottom-0")} />
            ))}

            <div className="grid gap-y-10 lg:grid-cols-[1fr_auto] lg:gap-x-5 lg:gap-y-[50px]">
                <p data-reveal="rise" className="text-xs font-medium text-mx-lilac uppercase [text-box:trim-both_cap_alphabetic]">{tabs[index].label}</p>

                <h2 id="insights-title" data-reveal-each="lines" className="flex flex-col gap-3 text-[clamp(2.25rem,4.73vw,3.96rem)] leading-[1] tracking-[-0.025em] md:gap-[15.84px] md:leading-[0.9155] lg:row-start-2">
                    <span className="font-medium text-mx-teal">{title[0]}</span>
                    <span>{title[1]}</span>
                </h2>

                <p data-reveal="lines" className="max-w-[458px] leading-[21px] text-mx-slate [text-box:trim-both_cap_alphabetic] lg:col-start-2 lg:row-start-1">{intro}</p>

                <Tabs.List
                    aria-label="Show"
                    data-reveal="rise"
                    className="relative grid h-14 w-full max-w-[311px] auto-cols-fr grid-flow-col rounded-full bg-[#F8F8F8] p-1 lg:col-start-2 lg:row-start-2 lg:w-[311px] lg:self-end lg:justify-self-end"
                >
                    <span ref={pillRef} aria-hidden className="absolute inset-y-1 left-1 rounded-full bg-[#13127F]" style={{ width: `calc((100% - 8px) / ${tabs.length})` }} />
                    {tabs.map((tab) => (
                        <Tabs.Tab
                            key={tab.id}
                            value={tab.id}
                            className={cn(
                                // The design's labels sit 3.5px left of centre.
                                "relative cursor-pointer rounded-full pr-[7px] tracking-[-0.025em] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                                tab.id === open ? "font-medium text-[#FFFCE1]" : "text-[#2D2D2D] hover:text-mx-cobalt",
                            )}
                        >
                            {tab.label}
                        </Tabs.Tab>
                    ))}
                </Tabs.List>
            </div>

            <div data-reveal="draw" className="mt-12 border-t-2 border-mx-navy md:mt-[74px]" />

            {tabs.map((tab) => (
                // As tall as a row of cards with its controls, so the page below doesn't
                // jump when a tab has nothing in it.
                <Tabs.Panel key={tab.id} value={tab.id} className="mt-12 min-h-[365px] outline-none md:mt-[74px]">
                    <Reveal animate={switched}>
                        {tab.items.length > 0 ? (
                            <InsightsCarousel label={tab.label} items={tab.items} />
                        ) : (
                            <p className="max-w-[458px] text-2xl leading-[34px] font-medium tracking-[-0.6px] text-[#F7F7F7]">{tab.empty}</p>
                        )}
                    </Reveal>
                </Tabs.Panel>
            ))}
        </Tabs.Root>
    )
}
