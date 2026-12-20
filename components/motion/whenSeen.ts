import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

// A little way up the screen, so an effect is seen from its start.
const LINE = 0.88

// For effects that play once, when they're scrolled to. If the element is off screen, onWait
// runs now, to set the starting state unseen, and onSeen when it comes into view from either
// side. If it's already on screen nothing runs, because it would change under the reader's
// eyes. A link that jumps right past it doesn't use it up. Returns the cleanup.
export function whenSeen(element: HTMLElement, { onWait, onSeen }: { onWait: () => void; onSeen: () => void }) {
    const { top, bottom } = element.getBoundingClientRect()
    if (bottom > 0 && top < window.innerHeight * LINE) return () => {}

    onWait()
    const trigger = ScrollTrigger.create({
        trigger: element,
        start: `top ${LINE * 100}%`,
        end: "bottom top",
        onToggle: (self) => {
            if (!self.isActive) return
            self.kill()
            onSeen()
        },
    })
    return () => trigger.kill()
}
