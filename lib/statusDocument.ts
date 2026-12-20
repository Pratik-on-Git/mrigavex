import { LOGO_PATH } from "@/lib/logo"
import { SITE } from "@/lib/site"
import { statusPage, type StatusCode } from "@/lib/statusPages"
import { WEBSITE_CONTACT, WEBSITE_HOME } from "@/routes/WebsiteRoute"

// A complete error page with its real HTTP status, for route handlers and proxy.ts:
//
//     return statusDocument(403)
//
// It's an HTML string because Next pages can only answer 404 or 500, and it drops the status
// from a proxy rewrite. Everything is inline, so the page still looks right when the rest of
// the site is failing. It matches StatusContent, which is the one shown inside the site.
// All the text comes from our own files, so nothing needs escaping.
export function statusDocument(code: StatusCode, init: ResponseInit = {}) {
    const { title, description, retry } = statusPage(code)
    const headers = new Headers(init.headers)
    headers.set("Content-Type", "text/html; charset=utf-8")
    headers.set("Cache-Control", "no-store")
    headers.set("X-Robots-Tag", "noindex")

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${SITE.themeColor}">
<title>${title.replace(/\.$/, "")} | ${SITE.name}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;background:#030823;color:#fff;font-family:Geist,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
header{background:#00010d}
.wrap{width:100%;max-width:1340px;margin:0 auto;padding:0 20px}
header .wrap{height:72px;display:flex;align-items:center}
header svg{display:block;height:25px;width:64px;fill:#959bff}
main{flex:1;display:flex;align-items:center;padding:64px 0}
main .wrap{display:flex;flex-direction:column;gap:40px}
.code{font-size:clamp(7rem,27vw,21rem);line-height:1;margin:-.1em 0;font-weight:500;letter-spacing:-.06em;padding-right:.06em;background:linear-gradient(160deg,#73c2ff,#515ae2 55%,#202463);-webkit-background-clip:text;background-clip:text;color:transparent}
.eyebrow{font-size:12px;font-weight:500;letter-spacing:.025em;text-transform:uppercase;color:#b3b7ff}
h1{margin-top:16px;font-size:clamp(2.5rem,5vw,4rem);line-height:1;font-weight:500;letter-spacing:-.025em}
.text{margin-top:20px;max-width:32rem;font-size:18px;line-height:1.55;color:#929ba5}
.actions{margin-top:32px;display:flex;flex-wrap:wrap;gap:12px}
a{border-radius:8px}
a:focus-visible{outline:2px solid #b3b7ff;outline-offset:2px}
.actions a{display:flex;align-items:center;height:56px;padding:0 24px;border:1px solid #5e64cf;color:#b3b7ff;font-weight:500;text-decoration:none}
.actions a:hover{opacity:.9}
.actions a:first-child{border-color:#fff;background:#fff;color:#202463}
@media(min-width:768px){.wrap{padding:0 40px}}
@media(min-width:1024px){main .wrap{flex-direction:row-reverse;align-items:center;justify-content:space-between}}
@media(min-width:1280px){.wrap{padding:0 100px}}
</style>
</head>
<body>
<header><div class="wrap"><a href="${WEBSITE_HOME}" aria-label="${SITE.name} home"><svg viewBox="0 0 64 25" aria-hidden="true"><path d="${LOGO_PATH}"/></svg></a></div></header>
<main><div class="wrap">
<p class="code" aria-hidden="true">${code}</p>
<div>
<p class="eyebrow">Error ${code}</p>
<h1>${title}</h1>
<p class="text">${description}</p>
<div class="actions">${retry ? `<a href="">Try again</a>` : ""}<a href="${WEBSITE_HOME}">Home</a><a href="${WEBSITE_CONTACT}">Contact</a></div>
</div>
</div></main>
</body>
</html>`

    return new Response(html, { ...init, status: code, headers })
}
