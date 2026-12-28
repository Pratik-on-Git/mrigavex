import PageMotion from "@/components/motion/PageMotion"
import PageTransition from "@/components/motion/PageTransition"

// Unlike the layout, a template is new for every page, so each public page added here gets
// the page transition and the motion its markup asks for (PageMotion) without doing anything.
// The links choose the transition: see lib/pageTransitions.ts.
export default function WebsiteTemplate({ children }: { children: React.ReactNode }) {
    return (
        <>
            <PageTransition />
            {children}
            <PageMotion />
        </>
    )
}
