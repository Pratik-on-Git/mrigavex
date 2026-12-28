import { ArrowRightIcon } from "lucide-react"
import IconSwap from "@/components/motion/IconSwap"
import { cn } from "@/lib/utils"

// The design's filled "arrow-right" button icon: a 20px circle in a 24px box.
// Decorative: the button's label already says where it goes. `className` sets
// the circle and arrow colours.
export default function ArrowCircle({ className }: { className?: string }) {
    return (
        <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
            <span className={cn("arrow-disc flex size-5 items-center justify-center rounded-full", className)}>
                <IconSwap icon={ArrowRightIcon} className="size-3" strokeWidth={2.75} />
            </span>
        </span>
    )
}

// The same icon as the design draws it ("vuesax/bold/arrow-right"): one shape in the
// text colour with the arrow cut out of it, so what's behind shows through.
export function ArrowCutout() {
    return (
        <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="size-6 shrink-0">
            <path
                fillRule="evenodd"
                d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2Zm4.03 10.53-3 3c-.15.15-.34.22-.53.22s-.38-.07-.53-.22a.754.754 0 0 1 0-1.06l1.72-1.72H8.5c-.41 0-.75-.34-.75-.75s.34-.75.75-.75h5.19l-1.72-1.72a.754.754 0 0 1 0-1.06c.29-.29.77-.29 1.06 0l3 3c.29.29.29.77 0 1.06Z"
            />
        </svg>
    )
}
