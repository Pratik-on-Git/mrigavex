// The copy for every error page, by HTTP status code. Add a row and the code works
// everywhere: /status/<code>, statusDocument() and <StatusContent>.
// No imports, so the browser, the proxy and `node --test` can all load it.

type StatusPage = {
    title: string
    description: string
    // Trying again could work, so the page offers it.
    retry?: boolean
}

export const STATUS_PAGES = {
    400: { title: "That request didn’t make sense.", description: "The link may be incomplete or mistyped. Check it, or start again from the home page." },
    401: { title: "You need to sign in.", description: "This page is only available to people who are signed in." },
    402: { title: "Payment is required.", description: "This page isn’t available without a payment. If you didn’t expect this, please get in touch." },
    403: { title: "You can’t open this page.", description: "You don’t have permission to see it. If you think you should, please get in touch." },
    404: { title: "This page doesn’t exist.", description: "It may have moved. Try one of these instead." },
    405: { title: "That isn’t possible here.", description: "This address doesn’t accept that kind of request." },
    408: { title: "That took too long.", description: "The connection timed out before your request arrived. Please try again.", retry: true },
    409: { title: "Something changed in the meantime.", description: "Your request conflicts with a newer change. Reload the page and try again.", retry: true },
    410: { title: "This page is gone.", description: "It was removed for good. Try one of these instead." },
    413: { title: "That’s too large to send.", description: "Please shorten it or send a smaller file." },
    414: { title: "That link is too long.", description: "Check the address, or start again from the home page." },
    415: { title: "That format isn’t supported.", description: "Please try again with a different type of file." },
    422: { title: "Some details weren’t right.", description: "We understood the request but couldn’t use it. Check the details and try again." },
    429: { title: "Too many requests.", description: "Please wait a few minutes, then try again.", retry: true },
    451: { title: "This page isn’t available.", description: "We can’t show it for legal reasons." },
    500: { title: "Something went wrong.", description: "The problem is on our side. Please try again. If it keeps happening, come back in a little while.", retry: true },
    501: { title: "That isn’t available yet.", description: "This site doesn’t support that request." },
    502: { title: "We’re having trouble connecting.", description: "One of our servers sent a bad reply. Please try again in a moment.", retry: true },
    503: { title: "We’ll be right back.", description: "The site is briefly unavailable, for maintenance or because it’s busy. Please try again in a few minutes.", retry: true },
    504: { title: "That took too long.", description: "One of our servers didn’t reply in time. Please try again in a moment.", retry: true },
} satisfies Record<number, StatusPage>

export type StatusCode = keyof typeof STATUS_PAGES

export const statusPage = (code: StatusCode): StatusPage => STATUS_PAGES[code]

// The code in a URL, or null if there's no page for it.
export function parseStatusCode(value: string): StatusCode | null {
    return /^\d{3}$/.test(value) && Object.hasOwn(STATUS_PAGES, value) ? (Number(value) as StatusCode) : null
}
