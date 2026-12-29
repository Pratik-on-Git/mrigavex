import { prefersReducedMotion } from "@/lib/reducedMotion"

// Opening a WebGL canvas and compiling its shaders takes the browser up to 30ms at a time, and
// the page has eight of them. Set up while they're scrolled to, several at once, they made the
// scroll stop for up to 170ms. So they wait in this queue. It sets them up one by one, each in
// steps with frames between them, and gets ahead of the visitor by using the moments when the
// page isn't being scrolled.

// This close to the screen, a canvas is set up even while the page scrolls.
const NEAR = "800px"
// The hero's opening goes first, and the page has to have been still for a moment.
const OPENING_MS = 3000
const QUIET_MS = 250

// Lets the browser draw a frame before the next step.
export type Pause = () => Promise<void>
type Job = { host: Element; run: (pause: Pause) => Promise<void>; isNear: boolean }

let jobs: Job[] = []
let isRunning = false
let timer = 0
let lastScroll = 0

const nextFrame: Pause = () =>
    new Promise((resolve) => {
        // Frames stop in a background tab, and the queue may as well wait there too. The timeout
        // puts the step after the frame's own work.
        requestAnimationFrame(() => setTimeout(resolve))
    })

const quietIn = () => Math.max(OPENING_MS - performance.now(), lastScroll + QUIET_MS - performance.now())

const onScroll = () => {
    lastScroll = performance.now()
}

const nearby = () =>
    new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                const job = jobs.find(({ host }) => host === entry.target)
                if (job) job.isNear = entry.isIntersecting
            }
            advance()
        },
        { rootMargin: NEAR },
    )
let observer: IntersectionObserver | null = null

async function advance() {
    window.clearTimeout(timer)
    if (isRunning) return
    const job = jobs.find(({ isNear }) => isNear) ?? jobs[0]
    if (!job) {
        window.removeEventListener("scroll", onScroll)
        return
    }
    const wait = job.isNear ? 0 : quietIn()
    if (wait > 0) {
        timer = window.setTimeout(advance, wait)
        return
    }

    isRunning = true
    jobs = jobs.filter((other) => other !== job)
    observer?.unobserve(job.host)
    // If it fails, the still picture stays, which is the same without the motion.
    await job.run(nextFrame).catch(() => {})
    await nextFrame()
    isRunning = false
    advance()
}

// Runs `setup` when it's this host's turn. It gets a signal that says the page has gone, to
// check after every wait, and may return what undoes it. With reduced motion it never runs.
// Returns the cleanup.
export function queueSetup(host: Element, setup: (pause: Pause, signal: AbortSignal) => Promise<(() => void) | void>) {
    if (prefersReducedMotion()) return () => {}

    const gone = new AbortController()
    let undo: (() => void) | void
    const job: Job = {
        host,
        isNear: false,
        run: async (pause) => {
            undo = await setup(pause, gone.signal)
            if (gone.signal.aborted) undo?.()
        },
    }
    if (jobs.length === 0) window.addEventListener("scroll", onScroll, { passive: true })
    jobs.push(job)
    observer ??= nearby()
    // Its first report, with whether the host is near, starts the queue.
    observer.observe(host)

    return () => {
        gone.abort()
        observer?.unobserve(host)
        jobs = jobs.filter((other) => other !== job)
        undo?.()
    }
}
