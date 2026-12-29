import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

// A little way up the screen, so an effect is seen from its start.
const LINE = 0.88

type Watch = {
    element: HTMLElement
    onWait: () => void
    onSeen: () => void
}

// For effects that play once, when they're scrolled to. If the element is off screen, onWait
// runs now, to set the starting state unseen, and onSeen when it comes into view from either
// side. If it's already on screen nothing runs, because it would change under the reader's
// eyes. A link that jumps right past it doesn't use it up. Returns the cleanup.
export const whenSeen = (element: HTMLElement, effect: Omit<Watch, "element">) => whenEachSeen([{ element, ...effect }])

// The same for many at once. All are measured before any is changed, or the browser would
// lay the page out again for every one of them.
export function whenEachSeen(watches: Watch[]) {
    const waiting = watches.filter(({ element }) => {
        const { top, bottom } = element.getBoundingClientRect()
        return bottom <= 0 || top >= window.innerHeight
    })
    waiting.forEach(({ onWait }) => onWait())
    const triggers = waiting.map(({ element, onSeen }) =>
        ScrollTrigger.create({
            trigger: element,
            start: `top ${LINE * 100}%`,
            end: "bottom top",
            onToggle: (self) => {
                if (!self.isActive) return
                self.kill()
                onSeen()
            },
        }),
    )
    return () => triggers.forEach((trigger) => trigger.kill())
}
