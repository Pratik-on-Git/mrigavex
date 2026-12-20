import { LOGO_PATH } from "@/lib/logo"
import { cn } from "@/lib/utils"

// The MVX mark. Inline, so it stays sharp at any size and takes its colour from the text
// colour. Decorative: links around it carry the name. Set the size with a height.
export default function Logo({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 64 25" fill="currentColor" aria-hidden className={cn("block h-[25px] w-auto text-mx-logo", className)}>
            <path d={LOGO_PATH} />
        </svg>
    )
}
