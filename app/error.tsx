"use client"

import ErrorContent from "@/components/Application/Website/ErrorContent"

// Sign-in failed, or one of the layouts. No header or footer here: they may be what broke.
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
    return (
        <main className="flex min-h-svh flex-col justify-center bg-mx-deep">
            <ErrorContent error={error} retry={retry} />
        </main>
    )
}
