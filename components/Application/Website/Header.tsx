import Link from "next/link"
import { HOME_CONTENT } from "@/lib/content/home"
import { PAGE_FORWARD } from "@/lib/pageTransitions"
import { SITE } from "@/lib/site"
import { WEBSITE_HOME } from "@/routes/WebsiteRoute"
import HeaderNav, { type NavItem } from "./HeaderNav"
import Logo from "./Logo"

// The home page's sections, in page order. The insights tabs (Blogs, Events) come from the
// content file, so a tab added, renamed or removed there changes the menu too. Built here, on
// the server, so the page's copy isn't sent to the browser for it.
const NAV: NavItem[] = [
    { id: "about", label: "About" },
    { id: "financial-services", label: "Fintech" },
    { id: "expertise", label: "Services" },
    { id: "practice", label: "Sectors" },
    { id: "leadership", label: "Leadership" },
    ...HOME_CONTENT.insights.tabs.map(({ id, label }) => ({ id, label })),
]

// 72px sticky bar from the design, with the page blurred behind it. The name keeps it still
// while pages change underneath (Page transitions, app/globals.css).
const Header = () => (
    <header className="sticky top-0 z-50 bg-mx-ink/95 backdrop-blur-[17px] [view-transition-name:site-header]">
        <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-black"
        >
            Skip to content
        </a>
        <div className="site-wrap flex h-[72px] items-center justify-between">
            <Link href={WEBSITE_HOME} transitionTypes={PAGE_FORWARD} aria-label={`${SITE.name} home`}>
                <Logo />
            </Link>
            <HeaderNav items={NAV} />
        </div>
    </header>
)

export default Header
