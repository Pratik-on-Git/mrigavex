// CSS animations are switched off for these visitors in app/globals.css. GSAP knows nothing
// about that, so everything that animates with it asks here first.
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
