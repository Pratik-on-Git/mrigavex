import { cn } from "@/lib/utils"

// A tick in a circle that draws itself once, when it appears: the circle closes, then the tick
// follows. The shapes are lucide's CircleCheck, so it ends up looking like the other icons.
// Both lines are fully drawn without the animation, which is what reduced motion gets.
export default function DrawnCheck({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-6", className)}>
            {/* Starts at the top instead of on the right. */}
            <circle cx="12" cy="12" r="10" pathLength={1} transform="rotate(-90 12 12)" className="animate-draw motion-reduce:animate-none" />
            <path d="m9 12 2 2 4-4" pathLength={1} className="animate-draw [animation-delay:450ms] [animation-duration:300ms] motion-reduce:animate-none" />
        </svg>
    )
}
