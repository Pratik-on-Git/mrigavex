import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

// An arrow that leaves in the direction it points when its link or button is hovered, while
// another follows it in. At rest it's just the icon. Size it with className. The movement is
// in app/globals.css (.icon-swap).
export default function IconSwap({ icon: Icon, direction = "right", strokeWidth, className }: { icon: LucideIcon; direction?: "right" | "up" | "up-right"; strokeWidth?: number; className?: string }) {
    return (
        <span aria-hidden data-direction={direction} className={cn("icon-swap relative block shrink-0 overflow-clip", className)}>
            <Icon className="size-full" strokeWidth={strokeWidth} />
            <Icon className="absolute inset-0 size-full" strokeWidth={strokeWidth} />
        </span>
    )
}
