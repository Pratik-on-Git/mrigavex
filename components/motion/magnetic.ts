import { gsap } from "gsap"

// Shares of the pointer's distance from the middle: the button, and its label a little more.
const PULL = 0.22
const LABEL_PULL = 0.12

// data-magnetic: the button leans towards the mouse and settles back when it leaves. Returns
// the cleanup.
export function watchMagnets() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {}

    const cleanups = [...document.querySelectorAll<HTMLElement>("[data-magnetic]")].map((button) => {
        const contents = [...button.children]
        const parts = [button, ...contents]
        const move = (x: number, y: number, duration: number, ease: string) => {
            gsap.to(button, { x: x * PULL, y: y * PULL, duration, ease, overwrite: "auto" })
            if (contents.length) gsap.to(contents, { x: x * LABEL_PULL, y: y * LABEL_PULL, duration, ease, overwrite: "auto" })
        }
        const onMove = (event: PointerEvent) => {
            // Not while the hero's opening is still moving it: GSAP would start from halfway.
            if (event.pointerType === "touch" || button.getAnimations().some((animation) => animation instanceof CSSAnimation)) return
            const box = button.getBoundingClientRect()
            // Measured from where the button belongs, not from where it has been pulled to.
            const x = event.clientX - (box.left + box.width / 2 - Number(gsap.getProperty(button, "x")))
            const y = event.clientY - (box.top + box.height / 2 - Number(gsap.getProperty(button, "y")))
            move(x, y, 0.6, "power3.out")
        }
        const onLeave = () => {
            gsap.to(parts, { x: 0, y: 0, duration: 1.1, ease: "elastic.out(1, 0.5)", overwrite: "auto", clearProps: "transform" })
        }
        button.addEventListener("pointermove", onMove, { passive: true })
        button.addEventListener("pointerleave", onLeave)
        return () => {
            button.removeEventListener("pointermove", onMove)
            button.removeEventListener("pointerleave", onLeave)
            gsap.killTweensOf(parts)
            gsap.set(parts, { clearProps: "transform" })
        }
    })
    return () => cleanups.forEach((cleanup) => cleanup())
}
