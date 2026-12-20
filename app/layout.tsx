import type { Metadata, Viewport } from "next"
import LenisProvider from "@/components/Application/LenisProvider"
import { Toaster } from "@/components/ui/sonner"
import { SITE } from "@/lib/site"
import { cn } from "@/lib/utils"
import { fontVariables } from "./fonts"
import "./globals.css"

// The images come from files beside this one: opengraph-image.tsx (Twitter uses it too),
// favicon.ico, icon.svg and apple-icon.png.
export const metadata: Metadata = {
    metadataBase: new URL(SITE.url),
    title: { default: SITE.title, template: `%s | ${SITE.name}` },
    description: SITE.description,
    applicationName: SITE.name,
    // Canonicals are declared per public page so private routes never
    // inherit one pointing at the home page.
    robots: { index: true, follow: true },
    openGraph: {
        type: "website",
        locale: SITE.locale,
        siteName: SITE.name,
        title: SITE.title,
        description: SITE.description,
        url: SITE.url,
    },
    twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = {
    // Browser chrome matches the top navigation.
    themeColor: SITE.themeColor,
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        // "root" is already the browser's name for it, but unless it's written here React hides the
        // whole screen's layer during page transitions (components/motion/PageTransition).
        <html lang="en" className={cn("antialiased", fontVariables)} style={{ viewTransitionName: "root" }}>
            {/* min-h-svh, not min-h-full: Lenis sets html { height: auto }. */}
            <body className="flex min-h-svh flex-col bg-background font-sans text-foreground">
                {/* Smooth scrolling everywhere (public site, auth, admin). */}
                <LenisProvider>{children}</LenisProvider>
                <Toaster position="top-center" richColors closeButton />
            </body>
        </html>
    )
}
