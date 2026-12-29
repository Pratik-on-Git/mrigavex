"use client"

import { Suspense, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { MenuIcon } from "lucide-react"
import RollLabel from "@/components/motion/RollLabel"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { WEBSITE_CONTACT } from "@/routes/WebsiteRoute"
import SectionLink from "./SectionLink"

// `id` is the element on the home page the link goes to.
export type NavItem = { id: string; label: string }

// Rooted at "/" so they work from every page (see SectionLink).
const hrefOf = (id: string) => `/#${id}`

// Reports the page, and again when it changes. On its own because usePathname has to sit
// behind <Suspense>, and the links shouldn't wait for it.
function PageWatcher({ onPage }: { onPage: (pathname: string) => void }) {
    const pathname = usePathname()
    useEffect(() => onPage(pathname), [onPage, pathname])
    return null
}

// The section under the middle of the screen. A target can sit inside another
// (the Fintech card is in Services), so the one latest in the document wins.
// The header outlives the page under it, so the sections are looked up again for each page.
// The insights tabs share one section: only the open one's target has a height (InsightsTabs).
function useActiveSection(items: NavItem[], page: string) {
    const [active, setActive] = useState(items[0].id)

    useEffect(() => {
        const targets = items
            .map((item) => document.getElementById(item.id))
            .filter((node): node is HTMLElement => Boolean(node))
            .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        const visible = new Set<Element>()

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) visible.add(entry.target)
                    else visible.delete(entry.target)
                }
                const current = targets.filter((node) => visible.has(node) && node.offsetHeight > 0).at(-1)
                if (current) setActive(current.id)
                // Back above the first section (the hero): nothing is in the band.
                else if (targets[0] && targets[0].getBoundingClientRect().top > window.innerHeight / 2) setActive(items[0].id)
            },
            { rootMargin: "-45% 0px -50% 0px" }
        )
        targets.forEach((node) => observer.observe(node))
        return () => observer.disconnect()
    }, [items, page])

    return active
}

const letsTalkClass =
    "gradient-outline -m-px flex h-[43px] min-w-[96px] items-center justify-center px-5 text-xs font-medium text-mx-lilac focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac [--fill:linear-gradient(97.63deg,#202463_0%,#0A0D39_100%)] [--outline-gradient:linear-gradient(107.1deg,#5000FD_0%,#070C47_100%)]"

export default function HeaderNav({ items }: { items: NavItem[] }) {
    const [page, setPage] = useState("")
    const active = useActiveSection(items, page)
    const [open, setOpen] = useState(false)

    return (
        <>
            <Suspense fallback={null}>
                <PageWatcher onPage={setPage} />
            </Suspense>
            {/* Desktop: links + Let's Talk, 50px apart as designed. */}
            <div className="hidden items-center gap-[50px] md:flex">
                <nav aria-label="Main">
                    <ul className="flex items-center gap-6">
                        {items.map((item) => (
                            <li key={item.id}>
                                <SectionLink
                                    href={hrefOf(item.id)}
                                    aria-current={active === item.id ? "true" : undefined}
                                    className={cn(
                                        "text-xs font-medium transition-colors hover:text-mx-lilac focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                                        active === item.id ? "text-mx-lilac" : "text-[#717171]"
                                    )}
                                >
                                    <RollLabel>{item.label}</RollLabel>
                                </SectionLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <SectionLink href={WEBSITE_CONTACT} data-button="dark" className={letsTalkClass}>
                    <RollLabel>Let’s Talk</RollLabel>
                </SectionLink>
            </div>

            {/* Phones: Let's Talk stays visible, the links move into a sheet. */}
            <div className="flex items-center gap-3 md:hidden">
                <SectionLink href={WEBSITE_CONTACT} data-button="dark" className={letsTalkClass}>
                    <RollLabel>Let’s Talk</RollLabel>
                </SectionLink>
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger aria-label="Open menu" className="flex size-10 items-center justify-center rounded-lg text-mx-lilac">
                        <MenuIcon className="size-5" aria-hidden />
                    </SheetTrigger>
                    <SheetContent side="right" className="border-mx-line/40 bg-mx-ink p-6 text-white [&_[data-slot=sheet-close]]:text-white">
                        <SheetTitle className="text-sm font-medium text-mx-lilac">Menu</SheetTitle>
                        <nav aria-label="Mobile">
                            <ul className="mt-4 flex flex-col">
                                {items.map((item) => (
                                    <li key={item.id} className="border-b border-white/10">
                                        <SectionLink href={hrefOf(item.id)} onClick={() => setOpen(false)} className="block py-4 text-lg font-medium">
                                            {item.label}
                                        </SectionLink>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    </SheetContent>
                </Sheet>
            </div>
        </>
    )
}
