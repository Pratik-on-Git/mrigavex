import PageTransition from "@/components/motion/PageTransition"

// Unlike the layout, a template is new for every page, so each public page added here gets
// the page transition without doing anything. The links choose it: see lib/pageTransitions.ts.
export default function WebsiteTemplate({ children }: { children: React.ReactNode }) {
    return (
        <>
            <PageTransition />
            {children}
        </>
    )
}
