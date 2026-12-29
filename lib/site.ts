// Site identity — the single place to change the name, tagline and links.

// Canonical links, the sitemap and the share image all need the public address. Vercel fills in
// the second one by itself, so a deploy without NEXT_PUBLIC_SITE_URL still doesn't say localhost.
const vercelHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")

export const SITE = {
    name: "MRIGAVEX",
    title: "MRIGAVEX - Technology. Transformation. Advisory.",
    // Public contact address, shown in the contact section and the footer.
    email: "info@mrigavex.com",
    description: "Independent senior advisory across AI strategy, financial transformation and responsible venture growth.",
    url: rawUrl.replace(/\/+$/, ""),
    locale: "en_NL",
    // The top navigation's colour, for browser chrome and the installed icon (mx-ink).
    themeColor: "#00010d",
} as const

export const absoluteUrl = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`
