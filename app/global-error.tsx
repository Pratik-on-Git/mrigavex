"use client"

import ErrorContent from "@/components/Application/Website/ErrorContent"
import { fontVariables } from "./fonts"
import "./globals.css"

// The root layout itself failed, so this replaces it, <html> included. If the server fails
// before it can render anything, Next shows its own plain 500 page. Only a pages/ folder could
// change that one, and adding it makes useSearchParams and useParams nullable everywhere.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
    return (
        <html lang="en" className={`antialiased ${fontVariables}`}>
            <body className="font-sans">
                <main className="flex min-h-svh flex-col justify-center bg-mx-deep">
                    <ErrorContent error={error} retry={retry} />
                </main>
            </body>
        </html>
    )
}
