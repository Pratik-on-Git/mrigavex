"use client"

import { useEffect } from "react"
import { errorDigest } from "@/lib/errorDigest"
import { SITE } from "@/lib/site"
import { statusPage } from "@/lib/statusPages"
import { WEBSITE_HOME } from "@/routes/WebsiteRoute"
import StatusContent, { primaryButtonClass, secondaryButtonClass } from "./StatusContent"

// What the public error boundaries show. Home is a plain link on purpose: it reloads the site,
// which also clears whatever state caused the error.
export default function ErrorContent({ error, retry }: { error: unknown; retry: () => void }) {
    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <>
            {/* Error files can't export metadata. React moves this into the head. */}
            <title>{`${statusPage(500).title.replace(/\.$/, "")} | ${SITE.name}`}</title>
            <StatusContent code={500} reference={errorDigest(error)}>
                <button type="button" onClick={retry} data-button="light" className={primaryButtonClass}>
                    Try again
                </button>
                <a href={WEBSITE_HOME} data-button="dark" className={secondaryButtonClass}>
                    Home
                </a>
            </StatusContent>
        </>
    )
}
