"use client"

import { useEffect } from "react"
import { TriangleAlertIcon } from "lucide-react"
import AdminEmptyState from "@/components/Application/Admin/AdminEmptyState"
import { errorDigest } from "@/lib/errorDigest"

// An admin page failed. The sidebar stays, so the owner can still get to the others.
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
    useEffect(() => {
        console.error(error)
    }, [error])
    const reference = errorDigest(error)

    return (
        <div className="rounded-xl border border-border bg-background">
            <AdminEmptyState
                icon={TriangleAlertIcon}
                tone="danger"
                title="This page couldn't load"
                description={
                    <>
                        Something went wrong. Try again, or open another page.
                        {reference && <span className="mt-2 block font-mono text-xs">Ref: {reference}</span>}
                    </>
                }
                action={{ onClick: retry, label: "Try again" }}
            />
        </div>
    )
}
