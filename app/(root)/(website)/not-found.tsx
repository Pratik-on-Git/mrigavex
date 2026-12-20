import type { Metadata } from "next"
import NotFoundContent from "@/components/Application/Website/NotFoundContent"

export const metadata: Metadata = {
    title: "Page not found",
    robots: { index: false, follow: true },
}

// The 404 for the public site. The header and footer come from the layout.
export default function NotFound() {
    return <NotFoundContent />
}
