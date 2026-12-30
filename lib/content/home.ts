// Home page content (Figma "MRIGAVEX_2_WEBSITE"). Everything the page shows
// comes from here, so copy and images change without touching layout.
// tests/content-assets.test.ts fails if an image path stops matching a file.
//
// The copy was transcribed from a screenshot of the design: check it against
// the Figma before launch.
//
// TODO(content): still missing from the design's assets —
//   • vision.steps images: 01.png, Modular lilac pinwheel, Converging ribbons,
//     Endless Loop. The steps reuse the expertise graphics, tinted, until then.
//   • insights: the events
//   • leadership.moreHref (the "Know more" button stays hidden until it's set)
// All artwork is decorative, so it carries no alt text.

import type { LeadSource } from "../leadConfig.ts"

// How a graphic moves: see components/Application/Website/home/particles/behaviours.ts.
export type ParticleStyle = "burst" | "loops" | "target" | "scan" | "pinwheel" | "drive" | "breathe"

const GRAPHIC = {
    starburst: "/img/base/starburst.svg",
    loops: "/img/base/loops.svg",
    target: "/img/base/target.svg",
}

// A card in the insights section. `category` is who published it. `meta` is an article's reading
// time (at about 225 words a minute), or else what it is and when,
// or an event's date and place. With an `href` the card links there and shows the arrow.
export type InsightItem = { category: string; title: string; summary: string; meta: string; href?: string }

export const HOME_CONTENT = {
    hero: {
        // Only the share image uses this file: the page draws its background in code (HeroBackdrop).
        background: { src: "/img/hero/bg.png" },
        object: { src: "/img/hero/Object.png", width: 1467, height: 1500 },
        // One entry per line; the last is the gradient accent.
        title: ["Great Vision", "requires", "Great Strategies."],
        focus: ["AI Strategy. Financial Transformation.", "Responsible Venture Growth."],
        cta: "Let’s Shape What’s Next",
        location: ["Based in The Netherlands.", "Globally Engaged."],
        pathways: [
            { number: "01", label: "AI & Technology", target: "ai-strategy" },
            { number: "02", label: "Financial Services", target: "financial-services" },
            { number: "03", label: "Venture & Growth", target: "venture-growth" },
        ],
    },

    perspective: {
        eyebrow: "A clearer perspective",
        title: ["AI is moving fast.", "Make the right moves."],
        intro: "Complex change calls for more than a strategy deck. It calls for an advisor who has led transformation from the inside.",
        body: "MRIGAVEX works with boards, CEOs, CIOs and transformation leaders at the intersection of strategy, technology and execution. We bring decades of delivery experience and the independence to ask the difficult questions.",
        // `suffix` is the smaller "+" after a figure.
        proof: [
            { value: "29", suffix: "+", label: "Years leading enterprise technology transformation" },
            { value: "20", suffix: "+", label: "Countries of professional engagement" },
            { value: "EVP", label: "Executive leadership in global technology organisations" },
            { value: "PhD", label: "Doctoral qualification in leadership and technology" },
        ],
    },

    expertise: {
        eyebrow: "Our expertise",
        title: ["Complex Challenges.", "Clear Direction."],
        support: "Independent thinking, deep sector knowledge and a practical path from strategy to execution.",
        cards: [
            {
                id: "ai-strategy",
                topic: "ai",
                image: { src: GRAPHIC.starburst },
                particles: "burst",
                title: "AI Strategy & Technology Transformation",
                body: "Turn emerging technology into practical competitive advantage, from AI strategy and governance to adoption at enterprise scale.",
                cta: "Explore AI Advisory",
            },
            {
                id: "financial-services",
                topic: "financial",
                image: { src: GRAPHIC.loops },
                particles: "loops",
                title: "Financial Services Transformation",
                body: "Navigate Fintech disruption, modernise core platforms and build the operating models that move financial institutions forward.",
                cta: "Explore Financial Services",
            },
            {
                id: "venture-growth",
                topic: "venture",
                image: { src: GRAPHIC.target },
                particles: "target",
                title: "Responsible Venture & Business Growth",
                body: "Build meaningful partnerships, assess investment opportunities and enter new markets with informed, sustainable ambition.",
                cta: "Explore Venture Advisory",
            },
        ] as { id: string; topic: LeadSource; image: { src: string }; particles: ParticleStyle; title: string; body: string; cta: string }[],
    },

    practice: {
        eyebrow: "Explore the practice",
        titleStart: "Expertise that connects",
        titleEnd: "the whole picture.",
        pill: "Connect with us",
        body: "From an independent board perspective to the detail of delivery.",
        links: [
            { label: "AI, Technology & Leadership", topic: "ai" },
            { label: "Financial Services & Digital Change", topic: "financial" },
            { label: "Venture, Partnerships & International Growth", topic: "venture" },
            { label: "Executive, Board & Thought Leadership", topic: "contact" },
        ] as { label: string; topic: LeadSource }[],
    },

    vision: {
        eyebrow: "From vision to value",
        cta: "Let’s Think Together",
        intro: ["Senior attention at every stage.", "Accountability beyond the recommendation."],
        title: ["Think Clearly.", "Move Deliberately."],
        // `tint` recolours the stand-in graphics; drop it with the final art,
        // which has its colour baked in like the expertise graphics.
        steps: [
            {
                title: "Diagnose",
                body: "Begin with an honest, unfiltered diagnosis of where the challenge truly lies.",
                image: { src: GRAPHIC.target },
                particles: "scan",
            },
            {
                title: "Design",
                body: "Co-create an ambitious transformation architecture grounded in actual capability.",
                image: { src: GRAPHIC.starburst },
                particles: "pinwheel",
                tint: "#C0852D",
            },
            {
                title: "Deliver",
                body: "Stay engaged through implementation, including its most demanding moments.",
                image: { src: GRAPHIC.starburst },
                particles: "drive",
                tint: "#2B8F8A",
            },
            {
                title: "Sustain",
                body: "Develop the independence to sustain and evolve what has been built.",
                image: { src: GRAPHIC.loops },
                particles: "breathe",
                tint: "#A05DDB",
            },
        ] as { title: string; body: string; image: { src: string }; particles: ParticleStyle; tint?: string }[],
    },

    leadership: {
        eyebrow: "Leadership",
        title: ["Tech moves fast.", "Experience moves further."],
        name: "Dr. Sudip Lahiri",
        role: "PhD • Founder & Principal Advisor",
        // 2× the 470×570 tile; the rounded corners are part of the image.
        portrait: { src: "/img/profile/Frame 1410189260 (1).png", alt: "Portrait of Dr. Sudip Lahiri", width: 940, height: 1140 },
        moreLabel: "Know more about Dr. Sudip Lahiri",
        moreHref: null as string | null,
        bio: [
            "Dr. Sudip Kumar Lahiri is the founder of MRIGAVEX, bringing nearly three decades of senior enterprise leadership experience in technology transformation across Europe, the United Kingdom, Asia, and beyond. He has led some of the most consequential technology transformation programmes at tier-1 financial institutions - combining deep strategic thinking with the hands-on delivery experience that is rare at the senior advisory level.",
            "His expertise spans AI and digital transformation, Fintech strategy, core banking platform modernisation, capital markets technology, payments innovation, and the full lifecycle of large-scale enterprise technology programmes. He is a recognised thought leader on the intersection of emerging technology and regulated financial services, with active roles in industry bodies and international business forums.",
        ],
    },

    // Each tab's cards, in order. Add or remove entries freely: the dots, the arrows and
    // the loop follow. `empty` shows while a tab has none. The tabs are also links in the
    // header; `id` is the link's address ("/#events"), so no section may use the same one.
    insights: {
        title: ["Our Talks.", "Our Perspective."],
        intro: "Explore how technology, finance and transformation shape business decisions. We write about where to invest, how to put new technology to work and what makes change stick.",
        tabs: [
            {
                id: "blogs",
                label: "Blogs",
                empty: "New articles will appear here.",
                items: [
                    // Published elsewhere, so the words are the sources' own, shortened. A date is
                    // left out where the source doesn't show one.
                    {
                        category: "The Irish Times",
                        title: "Harnessing AI to drive financial services enterprise transformation in Ireland",
                        summary: "HCLTech reveals AI’s role in boosting banks’ competitive edge with enhanced customer engagement.",
                        meta: "Sponsored - 5 min read",
                        href: "https://www.irishtimes.com/sponsored/2025/03/25/harnessing-ai-to-drive-financial-services-enterprise-transformation-in-ireland/",
                    },
                    {
                        category: "FStech",
                        title: "Banking’s GenAI evolution: Beyond the hype, building the future",
                        summary: "In an era where AI promises to reshape banking’s fundamental operations, how do institutions separate genuine transformation opportunities from temporary trends?",
                        meta: "Video",
                        href: "https://www.fstech.co.uk/fst/hcltech-bankings-genai-evolution-qavideo.php",
                    },
                    {
                        category: "Irish Tech News",
                        title: "We are playing a challenger role",
                        summary: "Sudip talks about his background, financial services, Brexit, cryptocurrencies and more.",
                        meta: "Interview",
                        href: "https://irishtechnews.ie/we-are-playing-a-challenger-role-sudip-lahiri-executive-vice-president-head-europe-uki-financial-services/",
                    },
                    {
                        category: "FinTech Magazine",
                        title: "How banks can use digital innovation to shape the future",
                        summary: "Over the past decade, digital transformation has revolutionised the banking, financial services and insurance (BFSI) landscape.",
                        meta: "3 min read",
                        href: "https://fintechmagazine.com/venture-capital/how-banks-can-use-digital-innovation-shape-future",
                    },
                    {
                        category: "Tech Observer",
                        title: "HCL eyes expansion, ties-up with apoBank to acquire German IT Consulting company",
                        summary: "Once the transaction gets through, HCL Technologies will own 51% while apoBank will own a 49% stake of gbs.",
                        meta: "2 min read",
                        href: "https://techobserver.in/news/business/hcl-eyes-expansion-ties-up-with-apobank-to-acquire-german-it-consulting-company-258718/",
                    },
                    {
                        category: "YouTube",
                        title: "Financial Services - Europe",
                        summary: "Sudip Lahiri gives a glimpse of our engagements in Europe and how we are helping banks and financial services achieve digital at scale.",
                        meta: "Video - Dec 2018",
                        href: "https://www.youtube.com/watch?v=nv7AGjhfuq4",
                    },
                    {
                        category: "Facebook",
                        title: "Sudip Lahiri - #HCLLithuaniaNEXT",
                        summary: "Hear from Sudip Lahiri on the inauguration of our largest new shore delivery center in Vilnius, Lithuania.",
                        meta: "Video",
                        href: "https://www.facebook.com/HCLTechOfficial/videos/sudip-lahiri-hcllithuanianext/552169172173218/",
                    },
                    {
                        category: "Facebook",
                        title: "As the world of finance transforms itself for the digital age",
                        summary: "We are working on some of the most exciting projects with major European financial services organizations. Sudip Lahiri comments on what makes HCL a unique fit for the region.",
                        meta: "Post",
                        href: "https://www.facebook.com/HCLTechOfficial/posts/as-the-world-of-finance-transforms-itself-for-the-digital-age-we-are-working-on-/10156782571215985/",
                    },
                ],
            },
            { id: "events", label: "Events", empty: "Upcoming talks and events will be announced here.", items: [] },
        ] as { id: string; label: string; empty: string; items: InsightItem[] }[],
    },

    contact: {
        eyebrow: "Start a conversation",
        title: ["Big Decisions.", "Let’s Talk."],
        body: "Facing complex technology-led change? Looking for an independent senior perspective? Let’s explore where MRIGAVEX can make a difference.",
        formTitle: "Begin a conversation",
    },

    footer: {
        tagline: ["Perception for complexity.", "Vision for what’s next."],
        copyright: "© 2026 MRIGAVEX. All rights reserved.",
        location: "Den Haag, Netherlands",
        strapline: "Technology. Transformation. Advisory.",
    },
}
