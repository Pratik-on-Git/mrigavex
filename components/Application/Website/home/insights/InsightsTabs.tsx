"use client"

import { useState } from "react"
import { Tabs } from "@base-ui/react/tabs"
import type { HOME_CONTENT } from "@/lib/content/home"
import { cn } from "@/lib/utils"
import InsightsCarousel from "./InsightsCarousel"

// The heading, the Blogs / Events switch, and the chosen tab's cards. The small label
// above the heading names the open tab.
export default function InsightsTabs({ content }: { content: typeof HOME_CONTENT.insights }) {
    const { tabs, title, intro } = content
    const [open, setOpen] = useState(tabs[0].id)
    const index = tabs.findIndex((tab) => tab.id === open)

    return (
        <Tabs.Root value={open} onValueChange={(value) => setOpen(value)}>
            <div className="grid gap-y-10 lg:grid-cols-[1fr_auto] lg:gap-x-5 lg:gap-y-[50px]">
                <p className="text-xs font-medium text-mx-lilac uppercase [text-box:trim-both_cap_alphabetic]">{tabs[index].label}</p>

                <h2 id="insights-title" className="flex flex-col gap-3 text-[clamp(2.25rem,4.73vw,3.96rem)] leading-[1] tracking-[-0.025em] md:gap-[15.84px] md:leading-[0.9155] lg:row-start-2">
                    <span className="font-medium text-mx-teal">{title[0]}</span>
                    <span>{title[1]}</span>
                </h2>

                <p className="max-w-[458px] leading-[21px] text-mx-slate [text-box:trim-both_cap_alphabetic] lg:col-start-2 lg:row-start-1">{intro}</p>

                <Tabs.List
                    aria-label="Show"
                    className="relative grid h-14 w-full max-w-[311px] auto-cols-fr grid-flow-col rounded-full bg-[#F8F8F8] p-1 lg:col-start-2 lg:row-start-2 lg:w-[311px] lg:self-end lg:justify-self-end"
                >
                    {/* The tabs are equal columns, so the pill moves by whole widths of itself. */}
                    <span
                        aria-hidden
                        className="absolute inset-y-1 left-1 rounded-full bg-[#13127F] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ width: `calc((100% - 8px) / ${tabs.length})`, transform: `translateX(${index * 100}%)` }}
                    />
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

            <div className="mt-12 border-t-2 border-mx-navy md:mt-[74px]" />

            {tabs.map((tab) => (
                // As tall as a row of cards with its controls, so the page below doesn't
                // jump when a tab has nothing in it.
                <Tabs.Panel key={tab.id} value={tab.id} className="mt-12 min-h-[365px] animate-in duration-500 outline-none fade-in slide-in-from-bottom-3 md:mt-[74px]">
                    {tab.items.length > 0 ? (
                        <InsightsCarousel label={tab.label} items={tab.items} />
                    ) : (
                        <p className="max-w-[458px] text-2xl leading-[34px] font-medium tracking-[-0.6px] text-[#F7F7F7]">{tab.empty}</p>
                    )}
                </Tabs.Panel>
            ))}
        </Tabs.Root>
    )
}
