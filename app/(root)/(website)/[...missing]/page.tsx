import { Suspense } from "react"
import { notFound } from "next/navigation"
import NotFoundContent from "@/components/Application/Website/NotFoundContent"

function Missing(): never {
    notFound()
}

// Catch-all so unknown URLs get their 404 inside the public layout. Next reloads the whole
// site on the way out of its own 404 (app/not-found.tsx), which would skip the page transition.
// notFound() sets the 404 status, and the title from ./not-found.tsx. On its own it would send
// an empty page that only JavaScript fills in, so the content is also here, outside its Suspense.
export default function MissingPage() {
    return (
        <>
            <NotFoundContent />
            <Suspense fallback={null}>
                <Missing />
            </Suspense>
        </>
    )
}
