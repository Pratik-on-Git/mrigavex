import { HOME_CONTENT } from "@/lib/content/home"
import InsightsTabs from "./insights/InsightsTabs"

// The design blurs an ellipse by 250px, twice. This is the gradient that comes out of it,
// fitted to the Figma export (0.6 levels of 255 off on average), so the browser has no
// blur to compute. It's centred above the section, in pixels, so it keeps its size.
const BACKGROUND =
    "radial-gradient(1998px 1175px at 50% -175px, #121087 8.3%, #131285 16.7%, #111177 25%, #100f6b 33.3%, #0e0e5d 41.7%, #0d0d4c 50%, #0b0b3c 58.3%, #0a0a2e 66.7%, #080822 75%, #070819 83.3%, #070715 91.7%, #050712 100%)"

// "Our Talks. Our Perspective.": blog posts and events, from lib/content/home.ts.
export default function Insights() {
    return (
        <section id="insights" data-stack aria-labelledby="insights-title" className="relative overflow-hidden text-white" style={{ background: BACKGROUND }}>
            <div className="site-wrap py-16 md:py-[100px]">
                <InsightsTabs content={HOME_CONTENT.insights} />
            </div>
        </section>
    )
}
