"use client"

import ErrorContent from "@/components/Application/Website/ErrorContent"

// A public page failed. The header and footer come from the layout, so they stay.
export default function WebsiteError({ error, retry }: { error: unknown; retry: () => void }) {
    return <ErrorContent error={error} retry={retry} />
}
