import type { MetadataRoute } from "next"
import { SITE } from "@/lib/site"
import { WEBSITE_HOME } from "@/routes/WebsiteRoute"

// For "Add to Home Screen", mainly on Android. It opens in the browser as usual: this is a
// website, not an app. The icons come from scripts/make-icons.mts.
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: SITE.name,
        short_name: SITE.name,
        description: SITE.description,
        start_url: WEBSITE_HOME,
        display: "browser",
        background_color: SITE.themeColor,
        theme_color: SITE.themeColor,
        icons: [
            { src: "/img/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/img/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/img/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    }
}
