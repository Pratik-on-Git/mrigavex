"use client"

import { Suspense, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { MenuIcon } from "lucide-react"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { WEBSITE_CONTACT } from "@/routes/WebsiteRoute"
import SectionLink from "./SectionLink"

const NAV = [
    { id: "about", label: "About" },
    { id: "financial-services", label: "Fintech" },
    { id: "expertise", label: "Services" },
    { id: "practice", label: "Sectors" },
    { id: "leadership", label: "Leadership" },
]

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
function useActiveSection(page: string) {
    const [active, setActive] = useState(NAV[0].id)

    useEffect(() => {
        const targets = NAV.map((item) => document.getElementById(item.id))
            .filter((node): node is HTMLElement => Boolean(node))
            .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        const visible = new Set<Element>()

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) visible.add(entry.target)
                    else visible.delete(entry.target)
                }
                const current = targets.filter((node) => visible.has(node)).at(-1)
                if (current) setActive(current.id)
                // Back above the first section (the hero): nothing is in the band.
                else if (targets[0] && targets[0].getBoundingClientRect().top > window.innerHeight / 2) setActive(NAV[0].id)
            },
            { rootMargin: "-45% 0px -50% 0px" }
        )
        targets.forEach((node) => observer.observe(node))
        return () => observer.disconnect()
    }, [page])

    return active
}

const letsTalkClass =
    "gradient-outline -m-px flex h-[43px] min-w-[96px] items-center justify-center px-5 text-xs font-medium text-mx-lilac transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac [--fill:linear-gradient(97.63deg,#202463_0%,#0A0D39_100%)] [--outline-gradient:linear-gradient(107.1deg,#5000FD_0%,#070C47_100%)]"

export default function HeaderNav() {
    const [page, setPage] = useState("")
    const active = useActiveSection(page)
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
                        {NAV.map((item) => (
                            <li key={item.id}>
                                <SectionLink
                                    href={hrefOf(item.id)}
                                    aria-current={active === item.id ? "true" : undefined}
                                    className={cn(
                                        "text-xs font-medium transition-colors hover:text-mx-lilac focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mx-lilac",
                                        active === item.id ? "text-mx-lilac" : "text-[#717171]"
                                    )}
                                >
                                    <span className="label-roll">
                                        <span data-label={item.label}>{item.label}</span>
                                    </span>
                                </SectionLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <SectionLink href={WEBSITE_CONTACT} data-magnetic className={letsTalkClass}>
                    Let’s Talk
                </SectionLink>
            </div>

            {/* Phones: Let's Talk stays visible, the links move into a sheet. */}
            <div className="flex items-center gap-3 md:hidden">
                <SectionLink href={WEBSITE_CONTACT} className={letsTalkClass}>
                    Let’s Talk
                </SectionLink>
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger aria-label="Open menu" className="flex size-10 items-center justify-center rounded-lg text-mx-lilac">
                        <MenuIcon className="size-5" aria-hidden />
                    </SheetTrigger>
                    <SheetContent side="right" className="border-mx-line/40 bg-mx-ink p-6 text-white [&_[data-slot=sheet-close]]:text-white">
                        <SheetTitle className="text-sm font-medium text-mx-lilac">Menu</SheetTitle>
                        <nav aria-label="Mobile">
                            <ul className="mt-4 flex flex-col">
                                {NAV.map((item) => (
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
