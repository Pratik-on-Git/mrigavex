import type { ReactNode } from "react"
import Link from "next/link"
import { PAGE_FORWARD } from "@/lib/pageTransitions"
import { statusPage, type StatusCode } from "@/lib/statusPages"
import { WEBSITE_CONTACT, WEBSITE_HOME } from "@/routes/WebsiteRoute"
import SectionLink from "./SectionLink"

const buttonClass =
    "flex h-14 cursor-pointer items-center rounded-lg px-6 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-lilac"
export const primaryButtonClass = `${buttonClass} bg-white text-mx-navy hover:opacity-90`
export const secondaryButtonClass = `${buttonClass} border border-mx-line text-mx-lilac hover:bg-white/5`

type StatusContentProps = {
    code: StatusCode
    // Matches a visitor's report to the server log.
    reference?: string
    // The buttons. Home and Contact unless given.
    children?: ReactNode
}

// An error page inside the site. The words come from lib/statusPages.ts, and lib/statusDocument.ts
// draws the same page for the codes a Next page can't answer with.
export default function StatusContent({ code, reference, children }: StatusContentProps) {
    const { title, description } = statusPage(code)

    return (
        <section className="site-wrap flex flex-col gap-10 py-16 text-white sm:py-24 lg:flex-row-reverse lg:items-center lg:justify-between">
            <p
                aria-hidden
                className="bg-[linear-gradient(160deg,#73C2FF,var(--color-mx-indigo)_55%,var(--color-mx-navy))] bg-clip-text pr-[0.06em] text-[clamp(7rem,27vw,21rem)] leading-[0.8] font-medium tracking-[-0.06em] text-transparent select-none"
            >
                {code}
            </p>
            <div>
                <p className="text-xs font-medium tracking-wide text-mx-lilac uppercase">Error {code}</p>
                <h1 className="mt-4 text-[clamp(2.5rem,5vw,4rem)] leading-none font-medium tracking-[-0.025em]">{title}</h1>
                <p className="mt-5 max-w-lg text-lg text-mx-slate">{description}</p>
                {reference && <p className="mt-3 font-mono text-xs text-mx-slate">Ref: {reference}</p>}
                <div className="mt-8 flex flex-wrap gap-3">
                    {children ?? (
                        <>
                            <Link href={WEBSITE_HOME} transitionTypes={PAGE_FORWARD} className={primaryButtonClass}>
                                Home
                            </Link>
                            <SectionLink href={WEBSITE_CONTACT} className={secondaryButtonClass}>
                                Contact
                            </SectionLink>
                        </>
                    )}
                </div>
            </div>
        </section>
    )
}
