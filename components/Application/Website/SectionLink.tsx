"use client"

import type { ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { PAGE_FORWARD } from "@/lib/pageTransitions"
import { WEBSITE_HOME } from "@/routes/WebsiteRoute"

// A link to a section of the home page ("/#about"). On the home page it stays a plain anchor,
// so Lenis glides there. From any other page it's a navigation with the page transition; a
// plain anchor would reload the site.
export default function SectionLink({ href, onClick, ...props }: ComponentProps<"a"> & { href: string }) {
    const router = useRouter()

    return (
        <a
            {...props}
            href={href}
            onClick={(event) => {
                onClick?.(event)
                const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
                if (event.defaultPrevented || newTab || window.location.pathname === WEBSITE_HOME) return
                event.preventDefault()
                router.push(href, { transitionTypes: PAGE_FORWARD })
            }}
        />
    )
}
