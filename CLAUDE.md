@AGENTS.md

# MRIGAVEX — project guide

Website for **MRIGAVEX**, an independent advisory firm (AI strategy, financial
transformation, responsible venture growth; founder Dr. Sudip Lahiri; based in
the Netherlands), with a private admin portal that only the owner can sign in
to. It began as a copy of `../debarpan-portfolio` and keeps its admin, auth and
lead pipeline. Built by the same team as EnergyFlow (`../EnergyFlow`) and
deliberately follows its file structure, naming and API conventions — check
EnergyFlow's `MASTER_DOCUMENTATION.md` when unsure how something "should" look,
then adapt it to TypeScript + Next 16.

## Scope (current)

- Public: **one page at /** (sections reached by anchor) plus a 404. There are no other public pages (`/status/<code>` serves error pages, see Error pages).
- Admin portal: **/admin/dashboard**, **/admin/leads**, **/admin/leads/details/[id]**, **/admin/trash?trashof=leads**, **/admin/settings**.
- Only feature with data: **contact-form leads**. All page copy and image paths live in `lib/content/home.ts`; site identity in `lib/site.ts`.
- **Built from the Figma frame "MRIGAVEX_2_WEBSITE"** (see Design system). Stand-ins waiting on the client are listed under Open items.

## Stack — and what's different from EnergyFlow

- **Next 16.5** (App Router, Turbopack). Read `node_modules/next/dist/docs/` before using an API. Key differences from EnergyFlow (Next 15):
  - `middleware.js` → **`proxy.ts`** (export `proxy`, Node runtime).
  - **Cache Components + Partial Prefetching are ON.** Any `cookies()`, `headers()`, `searchParams`, `params`, `usePathname()`/`useSearchParams()`, `Date.now()` or DB read must sit behind `<Suspense>` or a `"use cache"` scope, or the build fails ("blocking route"). Pattern used: static server `page.tsx` → client component inside `<Suspense>`.
  - `revalidateTag(tag, profile)` needs 2 args; `updateTag` for read-your-writes.
  - Admin GET route handlers call `connection()` (inside `requireAdmin`) so they're never prerendered; `catchError` calls `unstable_rethrow` so Next's control-flow errors aren't swallowed.
- **TypeScript strict** (EnergyFlow is JS). React 19.3, Tailwind v4, shadcn **base-vega** style = **Base UI** primitives (no `asChild`; use `render` prop, or `buttonVariants()` on a `<Link>`). `cn` comes from the `cn` package.
- **Geist** (sans) + **Geist Mono** everywhere, via `next/font/google` in `app/layout.tsx` → `--font-geist-*` → mapped to `font-sans`/`font-mono` in `app/globals.css`. Don't add other fonts (the design's one DM Sans glyph, the pathway "+", is a lucide icon).
- MongoDB + **Mongoose 9** (pre hooks have no `next`; use `returnDocument: "after"`, not `new: true`; filter type is `QueryFilter`). **Zod 4** (`z.email()`, `{ error: "…" }`, `z.iso.datetime()`), `@hookform/resolvers` 6, react-hook-form, TanStack Query (admin only), sonner, Nodemailer 10, jose, bcryptjs.
- `package.json` has `"type": "module"`. Node ≥ 22.18 (scripts/tests use Node's built-in TS type stripping).

## Structure (EnergyFlow layout)

```text
app/
  layout.tsx, fonts.ts, globals.css, not-found.tsx, error.tsx, global-error.tsx, robots.ts, sitemap.ts
  opengraph-image.tsx, manifest.ts, favicon.ico + icon.svg + apple-icon.png (generated)
  status/[code]/route.ts, api/[...missing]/route.ts (JSON 404)
  (root)/(website)/page.tsx + layout.tsx (Header/Footer)   ← the whole public site
  (root)/(website)/template.tsx (page transition), [...missing]/page.tsx + not-found.tsx (the public 404)
  (root)/(admin)/admin/{dashboard,leads,leads/details/[id],trash,settings,[...missing]}/page.tsx + layout.tsx + not-found.tsx
  (root)/auth/login/page.tsx + layout.tsx           ← no register / forgot-password, by design
  api/auth/{login,verify-otp,resend-otp,logout,logout-all,me,change-password}/route.ts
  api/lead/route.ts (GET admin list · POST public form), get/[id], update, mark-read, delete, export, stats
components/ui/                      shadcn primitives (+ native-select.tsx)
components/motion/                  reusable effects: Odometer, DrawnCheck, ScrambleText (+ scramble.ts), Collapse, Spinner, LoadingBar, PageTransition, whenSeen; PageMotion (+ reveals, scrubs, splitText, buttons), IconSwap, RollLabel
components/Application/Website/     Header(+HeaderNav), Footer, Logo, StatusContent, ErrorContent, contact/ContactForm, home/ (HomeHero, Perspective, Expertise, Vision, Leadership, ContactSection, TopicLink, ArrowCircle, Insights, setupQueue, particles/, backdrop/, insights/)
components/Application/Admin/       AdminShell, AdminProviders, PageHeader, AdminEmptyState, ConfirmDialog, TrashView, leads/*, dashboard/*, settings/*
components/Application/Auth/        LoginFlow
email/                              _shared.ts + one template per file (adminOtp, leadNotification, passwordChanged)
hooks/                              useDebounce, useUnsavedChanges
lib/                                helpers/config; lib/services/* = server-only data access; lib/content/* = page copy
models/                             Admin.model.ts, AdminOtp.model.ts, Lead.model.ts
routes/                             WebsiteRoute.ts, AdminPanelRoute.ts (path constants — never hardcode paths)
scripts/admin.mts                   owner account CLI
scripts/make-icons.mts              draws the favicon and app icons from lib/logo.ts
scripts/trace-graphics.mts          traces the expertise PNGs into the SVGs ParticleGraphic animates
scripts/trace-backdrop.mts         traces the Vision background PNG into backdrop/colours.ts
scripts/trace-hero.mts             measures hero/bg.png into backdrop/heroPicture.ts
tests/*.test.ts                     node:test on pure lib modules
proxy.ts
```

## Design system (Figma "MRIGAVEX_2_WEBSITE", 1340px wide)

- Frame 1340px, gutters 100px. Sections are full-bleed; content sits in the `site-wrap` utility (`app/globals.css`): max 1340px, gutters 20px → 40px (md) → 100px (xl). Section padding 100px on desktop.
- Colours are Tailwind tokens in `app/globals.css`, prefixed `mx-`: `mx-ink` nav/footer, `mx-night`/`mx-deep` dark sections, `mx-mist` light sections, `mx-navy` cards and text on light, `mx-line`/`mx-rule`/`mx-hairline` rules, `mx-logo`, `mx-lilac`, `mx-periwinkle`, `mx-indigo`, `mx-cobalt`, `mx-sky`, `mx-slate`, `mx-soft`. Use these, not raw hex, for new sections.
- Type (Geist): hero/Vision 90px, line-height 0.91, tracking −0.025em, weight 500 (`text-[clamp(3rem,6.72vw,5.625rem)]`); section headlines 63px (`text-[clamp(2.25rem,4.73vw,3.96rem)]`); intros 19.2/25; body 16/21; eyebrows 12px weight 500 uppercase; buttons 16px weight 500, height 56, radius 8 (the theme's `rounded-lg` is 10px). The gradient border on "Let’s Talk" and "Let’s Think Together" is the `gradient-outline` utility (`gradient-outline-clear` for see-through fills; don't go back to a ring around the fill, which left gaps at the corners); the Figma CSS leaves such borders out, so check the exported image. Cards radius 16.
- Page order: `HomeHero` → `Perspective` (#about) → `Expertise` (#expertise, cards #ai-strategy #financial-services #venture-growth, then #practice) → `Vision` → `Leadership` (#leadership) → `Insights` (#insights) → `ContactSection` (#contact). #top wraps the layout for "Back to top".
- Hero: `hero/bg.png` (drawn in code now, see Hero background) and `hero/Object.png` are 2× exports of the 1340×750 frame, measured by pixel-matching against the Figma export, so the 1910px / 25.52° layer values in the Figma CSS **do not apply to them**. The gradient stretches to fill the hero, and the horse is flush right at about 110% of the hero's height, overflowing the bottom by 7.2%: the client asked for it larger and its head a little left of the export. Don't slide it left instead, because the mane is cropped along the image's right edge and the cut would show. **The first screen is the nav plus everything above the pathway row: the row's top edge sits exactly on the bottom of the screen (100svh), and the row is below the fold.** The design is therefore a 1340×737 screen. Hero height comes from the screen's height, as a min-height so short screens scroll rather than clip; the headline and gaps scale with `min(vw, svh)`, using the design's sizes ÷ 737. The copy stays in the site column with the frame's 152:84 split of the free space. The scrim is "Rectangle 30" in hero units (45.26% to 129%). The horse's body blur is three masked copies, in `cqw` so it scales. Phones zoom the gradient so no pale edge sits behind text. At 1340×737 the hero is 750px tall, as in the design.
- To compare with an export, screenshot the section at the frame's size and score it per zone, in separate browser instances: a background tab isn't painted properly. If `.next-check` is deleted while `next start` runs, the page loads unstyled because the stylesheet returns 500, so check CSS is served before trusting a score.
- Header (72px, sticky, blurred): logo · anchor links (five sections, then one per insights tab, built in `Header` from `insights.tabs`) with scroll-spy (`useActiveSection` in `HeaderNav`, IntersectionObserver band at mid-screen; About while on the hero) · Let's Talk. Phones keep Let's Talk and move the links into a `Sheet`.
- `[id]` anchors use `scroll-margin-top: 5.5rem` to clear the header.
- Images live in `public/img/<section>/`; `tests/content-assets.test.ts` fails if a path in `lib/content/home.ts` doesn't exist (the build doesn't check). `next/image` in Next 16 uses `preload`, not the deprecated `priority`.
- The spec for everything below "Expertise that connects" (Leadership, contact, footer) was cut off when it was pasted, so those were built from the design screenshot. Check them against the Figma.

## Expertise and Vision card graphics (particles)

- `components/Application/Website/home/particles/`: `ParticleGraphic` (the component), `engine.ts` (springs, timing, WebGL2 drawing), `behaviours.ts` (what makes each card move differently). A card picks one with `particles` in `lib/content/home.ts`: `burst`, `loops`, `target` on the Expertise cards, and `scan`, `pinwheel`, `drive`, `breathe` on the Vision stages. Vision's colours come from a `mix-blend-color` overlay above the canvas, which needs `pointer-events-none` or it blocks hover.
- **Assets:** `public/img/base/{starburst,loops,target}.svg`, also used by Vision's stand-ins. They were traced from three PNGs by `node scripts/trace-graphics.mts` (needs `sharp`, a dev dependency). The PNGs aren't in the repo, so put them back in that folder to retrace. Two tones on purpose: the PNGs' other tones were resampling halos, and matching them to half the remaining error took seven tones and 850 KB.
- **Loading:** the SVG is first a plain `<img>`, so it is exact on first paint and is what visitors keep with reduced motion, no JavaScript or no WebGL2. When its turn comes in `setupQueue` (see Loading speed) the same file is fetched and a canvas replaces it after its first frame. Lost WebGL context falls back to the image.
- **Drawing the shapes** (`raster.ts`) happens in a worker, started by `rasteriseAway.ts`, or on the page if the browser can't. Keep those two files apart: a worker that imports the file that starts it makes `next build` hang without a message.
- **Why WebGL, not SVG nodes or Canvas 2D:** with all three cards running, measured at 1340px and 2×, SVG nodes took 79ms a frame and 15,000 Canvas 2D copies over 200ms. Off screen the loop stops (0ms script).
- **Two grids:** behaviours and springs run in JavaScript on a coarse motion grid (`NODE`, 12 units), uploaded each frame as a small texture. The GPU interpolates it for about 131,000 particles (`PARTICLE`, 2 units, about 1 CSS px on desktop) and adds each one's random stray and sparkle. This holds 16.7ms with about 2.2ms of script. Springs per particle in JavaScript already cost 7ms at 5 units, so make particles smaller here, not by adding JavaScript work per particle. Setup is done once per card, in steps with frames between them.
- **Pixel rules (don't break these):** particles copy a coverage texture rasterised at the canvas's device resolution, 1:1, to whole device pixels. The vertical scale comes from the whole number of rows, which is how the browser stretches the `<img>`. The canvas covers its box (`max(100cqw, 100cqh × ratio)`, because Expertise crops top and bottom and Vision's square cards crop the sides) and is centred by layout on the host, not cropped by `preserveAspectRatio`, or it lands a device pixel off the image and blurs at 1×. `DEAD_ZONE` stops small offsets cracking solid areas with hairlines; `MAX_GLOW` keeps dots distinct when bright.
- **Motion:** each card has its own intro (off-screen cards assemble on sight; ones already in view don't, or they'd flash), a continuous base animation while in view, and a hover field. Hovering or focusing a card also lifts its base animation (`ACTIVE_ENERGY`). A tap sends a ripple. Geometry constants in `behaviours.ts` are measured from each image, so re-measure them if the art changes.
- **To verify:** the animation never rests on screen, so to compare with the static file let the canvas settle off screen, freeze `requestAnimationFrame` (GSAP's ticker, which runs the loop, uses it), scroll back and screenshot. That needs `preserveDrawingBuffer`, forced from the test by wrapping `getContext`. Puppeteer's `clip` is in page coordinates, and an element screenshot resizes the viewport, which fires a false `pointerleave`. To catch mid-animation frames, slow `performance.now` from the test.

## Hero background (coded gradient and grain)

- `home/backdrop/`: `HeroBackdrop` (still picture, then canvas), `heroEngine.ts` (WebGL2), `heroPicture.ts` (generated: 64×36 colours, the grain's filter, its strength per tone). `stage.ts` (shader setup, run loop, pointer), `grid.ts` and `GradientStill` (the still picture: a PNG of one pixel per colour, made during the build and put in the HTML) are shared with Vision. The page doesn't load `hero/bg.png`: only the share image and `node scripts/trace-hero.mts` read it.
- The colours are control points of a cubic B-spline, because the edges are too steep for Vision's linear blend. The grain is white noise put through a filter measured from the picture, so it has the same weave and strength but isn't the same pixels. It's at 75% of the PNG's strength (`GRAIN_STRENGTH`), which is what image compression had left on the page, and is never drawn coarser than a screen pixel.
- The still picture (`heroStill.ts`) is the first paint, and stays without JavaScript or WebGL2 (no grain). The canvas fades in over it; motion builds up over 1.8s and stops off screen. Reduced motion gets one still canvas frame, with the grain.
- Motion: a slow two-pass drift that averages out to the design, a swell of light along the blue, and a slight lean to the mouse. The first, subtler version was "hardly visible" to the client: it has to show within a few seconds without looking for it, so don't go below this. The grain doesn't move.
- **Text:** behind the blocks marked `data-hero-text` (`MAX_TEXTS`, 2) the picture may get darker than the design but never lighter, so contrast never falls below the still picture's.
- The horse floats as one piece (`HorseFloat`, on `gsap.ticker`, writing the wrapper's transform itself because `gsap.set` on every frame was the page's largest scripting cost): a 7s loop with a slight tilt and a lean to the mouse, calmed twice at the client's request. It's drawn 2.5% larger with the extra past the right edge, because the mane's cut must never show. Don't animate inside the picture: a version that did (`heroHorse.ts` in commit 10217f8) was taken out at the client's request.
- Shaders compile in the background (`whenCompiled`), because waiting for them blocked a first visit for about 370ms.
- Scored against the old page: about 1 to 1.5 levels of 255 on average on desktop and tablet, 10 at worst. 60fps on Iris Xe up to 2962×1519.

## Vision background (coded gradient)

- `components/Application/Website/home/backdrop/`: `VisionBackdrop` (still picture, canvas and scrim), `engine.ts` (WebGL2 motion), `colours.ts` (generated 48×40 grid of colours). There is no image file. To retrace, run `node scripts/trace-backdrop.mts <2× PNG export>`; the PNG isn't in the repo.
- The 50px blur of the design's "Rectangle 30" is already in the colours; its gradient is `SCRIM`. Don't add `backdrop-filter`, which would blur the section again on every frame.
- `GradientStill` is the first paint, and what reduced motion and no WebGL2 get. The canvas starts on the same colours with `strength` 0, so the swap doesn't show, builds up over 2.5s and stops off screen. The client asked for visible, continuous motion, so only the still picture matches the Figma.
- Motion, all in the fragment shader in `engine.ts`: a three-pass liquid warp of the picture, rims that shift colour, and a lean towards the mouse (not touch). Silk folds and strands of light in the dark band were tried, and the client found them too much. The warp was then halved and slowed by a quarter at their request, so keep it gentle.
- The warp can carry pale light behind the copy, so up to the headline's right edge (`measureCopy`) brightness is capped and the excess turned violet. Re-measure the text's contrast over time if you change the warp, the cap or the copy's layout.
- Scored against a literal render of the Figma CSS at 1340×1061: about 0.7 levels of 255 on average, 5 at worst.

## Insights (Blogs / Events)

- `home/Insights.tsx` (section, background) → `home/insights/InsightsTabs.tsx` (heading, tab switch) → `InsightsCarousel.tsx`. Cards come from `insights.tabs` in `lib/content/home.ts`; dots, arrows and looping follow the number of entries.
- Blog cards are pieces published elsewhere, in the sources' own words. An item with `href` gets the arrow in the card's bottom right corner, a link that covers the whole card and opens a new tab.
- Each tab is also a header link (`/#blogs`, `/#events`): `useTabLinks` opens the tab. Its target is an empty span at the top of the section; only the open tab's has a height, which is what the scroll-spy goes by.
- The carousel is a native horizontal scroller with scroll snap. Arrows and dots glide with a Lenis instance of its own, which ignores wheels and touch. Snapping is off during a glide, or the browser pulls each step to a card. From 4 cards it loops: it rests on the second set of cards, with `aria-hidden` copies on both sides, and jumps by whole sets when it stops on a copy. With fewer it stops at the ends, and the controls hide if everything fits.
- The row is as wide as the screen, with the column's margins as padding, so cards bleed off both sides. Over those margins they blur (`EDGE_BLURS`) and fade to transparent (a mask on the row), at the client's request. Until it first moves, `data-start` hides the copies in the left margin, to match the design. The background is one radial gradient fitted to the Figma export in place of two 250px blurs.

## Card carousels on phones (`CardCarousel`)

- Below `md`, the Expertise cards and Vision stages are swipeable scroll-snap rows with the next card peeking; from `md` up they're the grids in `listClassName`. `CarouselControls` (arrows and dots) is shared with Insights.
- No looping: a copy of a card would be a second particle graphic.
- A link to a card (`#venture-growth`) only scrolls the page vertically, so `CardCarousel` also brings the card into the row on that click.
- The peeking card is about 20% visible, so `INTRO_FROM` in the particle engine has to stay below that or it sits blank.

## Motion components (`components/motion/`)

- **Everything that animates uses GSAP, and everything that scrolls uses Lenis** (the client's decision). Still CSS: hover and focus states, the hero's opening (it starts before scripts load), and the shadcn overlays in `components/ui`, because Base UI waits for their CSS animations before it closes them. The WebGL graphics keep their own springs and shaders, on `gsap.ticker`.
- Small, take props, and know nothing about leads or page copy. Each one handles reduced motion itself: the global rule in `globals.css` covers neither JavaScript animations nor delays, so ask `prefersReducedMotion()` (`lib/reducedMotion.ts`).
- `Odometer` (stat cards, sidebar badge, the figures in the Perspective proof row): GSAP moves each digit's strip through `--digit`. Rolls up from 0 when it appears, then between values; `trigger="view"` waits until it's scrolled to (`whenSeen`). Takes the same width as plain text, so the design's spacing holds. Screen readers get an `sr-only` number.
- `DrawnCheck` (contact form success, password changed toast): lucide's CircleCheck shapes. Fully drawn without the animation. GSAP rounds lengths to whole pixels, and these lines are 1 long, so the tweens need `autoRound: false`.
- `ScrambleText` (first line of the Perspective headline, the lead reference): the real text stays in the page and holds the space. The letters are drawn at positions measured from it, because laying them out again loses the kerning and wrapped the headline. Not for gradient-filled text, so not the hero.
- `whenSeen` (both of the above, on scroll): registers GSAP's ScrollTrigger and plays an effect once, from either direction, when the element passes 88% of the screen. Any part of it on screen at load: no effect. A link that jumps past it doesn't use it up. Reuse it for new scroll effects, and `whenEachSeen` for many at once: it measures them all before changing any. `PageMotion` also has Lenis call `ScrollTrigger.update`, because effects that follow the scroll tremble if they're a frame late.
- `Collapse` (lead rows): for table rows, `p-0` on the cells and a `Collapse` with the padding in each. `LeadsTable.foldAway` folds only after the server confirms, waits `COLLAPSE_MS`, refetches, then forgets the ids; without that last step a restored lead would stay folded.
- Agreed next, not built: swipe actions on the phone lead cards, and an admin-only dark mode toggle that spreads from the button. The public site stays in its Figma colours.

## Page motion (`PageMotion`)

- Sections stay server components and ask for motion with data attributes. `PageMotion`, in `(website)/template.tsx`, finds them and runs them, so new public pages get it too. The idea is that the page moves the way the copy talks: "Think Clearly." comes into focus, "Move Deliberately." takes its time, "Tech moves fast." is quick and "Experience moves further." is slow. The client asked for the UI to stay as it is, so nothing may be left on an element once it's done.
- `data-reveal="…"` (this element) and `data-reveal-each="…"` (each child), once, on scroll: `lines`, `lines-fast`, `lines-slow`, `deliberate`, `focus`, `rise`, `card`, `slide`, `draw` (its border), `uncover` (the portrait), `connect` (the practice headline). Several can be combined. They're in `reveals.ts`. Text that's split must be a single plain string that React doesn't change; use `rise` for the rest. Content that hydrates later (behind `<Suspense>`) isn't found, so put the attribute on a parent outside it.
- Tied to the scroll (`scrubs.ts`): `data-drift` (the hero's horse, the giant logo), `data-lit` (words light up), and `data-stack` (the section slides over the one before it, which falls behind and dims). `data-stack` sections and the ones before them need `relative`. Mouse only: on touch, scrolling doesn't wait for scripts and it would shake. No scaling, because it blurs the particle graphics. The dimming is an element of its own: as a CSS variable it restyled the whole section every frame.
- `splitText.ts` instead of GSAP's SplitText, which wrapped some paragraphs differently from the browser, so they jumped at the end.
- **One owner per element.** GSAP takes over whatever position it finds an element in. When the hero's opening (CSS) and `HorseFloat` (GSAP) shared an element, the horse jumped up to 54px on refresh and stayed off, differently each time. Hence the three nested layers around the horse: drift, opening, float.
- The opening (`.opening-*` in `globals.css`) plays only on the page the visitor arrives on. `PageMotion` then sets `data-opened` on `<html>`.
- `steadyLinks` puts a link's target in its place for the moment of the click, or Lenis would aim for where it is mid-motion.
- **Main buttons:** `data-button="dark|light|clear|pill"` (`buttons.ts`, colours in `globals.css`). Colour floods in from where the mouse enters and drains towards where it leaves, a light follows the mouse, the button leans and gives when pressed. Keyboard focus floods it from the middle, touch only presses, and reduced motion only fades the colour. Put the label in a `RollLabel`. It listens on the document, so buttons added later work, and nothing stays in the page at rest. White labels need the darker fill, or the light makes them hard to read.
- `IconSwap` (arrows), `RollLabel` (nav and buttons) and `.field-line` (form) are the other hover and focus effects.
- To verify: compare full-page screenshots with reduced motion on, before and after. Then scroll through with motion and check that no inline styles or `.text-slot` are left, and that positions match the reduced-motion page. For the opening, log the horse's `getBoundingClientRect` on every frame across reloads, with scripts delayed.

## Share image and icons

- `app/opengraph-image.tsx` draws the card (1200×630) from the hero's copy and art in `lib/content/home.ts`. It's cached, so it's made during the build, and it's a JPEG because WhatsApp skips previews over a few hundred KB. `sharp` is a normal dependency for this. The font is `assets/fonts/Geist-Medium.ttf`, because `ImageResponse` can't read next/font's files.
- Every page inherits it. A page that exports its own `openGraph` replaces the whole object, image included, so it needs its own `opengraph-image.tsx` next to it.
- The address in it comes from `NEXT_PUBLIC_SITE_URL` at build time, or Vercel's production domain if that's missing.
- Icons: after changing the logo (`lib/logo.ts`) or its colours, run `node scripts/make-icons.mts`. Don't edit `app/icon.svg` by hand.

## Loading speed

- **Don't build gradients from many SVG elements.** The two backgrounds were about 3,000 `<stop>`s, which cost a slow phone most of a second before first paint, and React again when it took over the page.
- `home/setupQueue.ts` sets up the WebGL graphics one by one, in steps, when the page isn't being scrolled (from 3s after opening) or when one is within 800px of the screen. Opening a context or compiling a shader blocks for up to 30ms, so put new canvases in the queue. Never ask for a program's link status before `whenCompiled`.
- Loaded only when needed: the WebGL engines and their colours, and zod with the form's schema (on first focus). If the schema can't load, the server's validation answers instead. Don't import `lib/zodSchema` for its values in anything the public page loads at once.
- Images are AVIF, then WebP. `public/img` is cached for 4 hours in `next.config.ts`, because its names have no hash. Geist Mono isn't preloaded.
- **To measure:** a production build, in a headless Chrome that has the real GPU (`--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11`), one run at a time. For a phone, 390px at 3×, CPU slowed 4×, 1.6Mbps with 150ms delay. Scroll it with `Input.dispatchTouchEvent` swipes and check `scrollY`: `synthesizeScrollGesture` with touch doesn't move the page, and looks perfectly smooth.

## Error pages

- The words for every code are in `lib/statusPages.ts`. Add a row and the code works everywhere.
- Inside the site: `StatusContent` (404) and `ErrorContent` (the error boundaries, with "Try again" and the log reference). Admin has its own `error.tsx` and `not-found.tsx`, which keep the sidebar.
- Other codes: `statusDocument(code)` returns a complete, self-contained HTML page with the real status. Use it in route handlers and `proxy.ts`. `/status/<code>` serves them, so a web server or CDN can use them as its error pages. It's HTML and not a Next page because pages can only answer 404 or 500, and `next start` drops the status from a proxy rewrite. Keep its look in step with `StatusContent`.
- What triggers them today: unknown addresses (404), crashes (500), and addresses with a broken `%` escape (400, from the proxy). The API answers with JSON. Nothing sends 402 and the rest yet.
- An error after the page has started streaming keeps its 200; only what's shown changes. If the server fails before rendering anything, Next shows its own 500 page (see `global-error.tsx` for why).

## Page transitions ("Color stack")

- The old page shrinks back and dims while the new one slides up over it. The header stays still, then the title and the text after it rise in. Today it plays between the 404 and the home page; new public pages get it from `(website)/template.tsx`.
- A link opts in with `transitionTypes={PAGE_FORWARD}`, or `PAGE_BACK` for "Back to …" links (`lib/pageTransitions.ts`). Links without one switch instantly, and so do the browser's Back and Forward (React skips them). Links to home page sections use `SectionLink`: it glides on the home page and navigates from any other.
- `PageTransition` sits beside the page's content, not around it, so the browser animates the whole screen. The keyframes are in `globals.css` and GSAP moves them along through `currentTime`, because it can't select `::view-transition` pseudo-elements.
- `view-transition-name: root` on `<html>` in `app/layout.tsx` looks redundant but isn't: without it React hides that layer, and the page changes with no movement while the timings still look right. Puppeteer screenshots don't show the layer either, so check it with a CDP screencast.
- The public 404 is a catch-all page. Next always reloads the site when leaving its own (`app/not-found.tsx`). `notFound()` sits in a `<Suspense>` next to the content: on its own it sends an empty page that only JavaScript fills in.
- `HeaderNav` stays mounted between pages, so its scroll-spy looks the sections up again for each one.

## Smooth scrolling (Lenis 1.3.27)

- One global instance: `components/Application/LenisProvider.tsx` (`<ReactLenis root>` in `app/layout.tsx`, so public site, auth and admin). Read it with `useLenis()`; for programmatic scrolling use `lenis.scrollTo(target)` — never `scrollTo({ behavior: "smooth" })` or CSS `scroll-behavior: smooth`.
- Options (module constant; the React adapter rebuilds the instance if options change): `lerp` 0.07 (the default is 0.1; the client wanted it smoother), `autoRaf: false` because `FrameLoop` runs it and counts a frame as 33ms at most (a slow one used to make links jump), `anchors` (1.6s, easing in and out; honours `scroll-margin-top`, so the global `[id] { scroll-margin-top: 5.5rem }` clears the sticky header), `allowNestedScroll` (sidebar, sheets, dialogs, tables, textareas scroll natively), `stopInertiaOnNavigate`, `respectReducedMotion`, `syncTouch: false` (touch stays native), `autoToggle: false`.
- **Overlays:** `ScrollLockSync` watches `<html>`/`<body>` and pauses Lenis whenever anything locks page scroll (Base UI sets `overflow-y: hidden` on `<html>`), resuming when it unlocks. Chosen over `autoToggle`, which needs `transition-behavior` (Safari ≥ 17.4/Firefox ≥ 129) and writes inline `overflow` that fights Base UI's lock.
- **Navigation:** `RouteSync` drops an in-flight glide on pathname change (layout effect, before paint) and on `popstate`, so Next's scroll-to-top and the browser's back/forward restoration win. Query-only changes are untouched.
- **Same-page `#hash` links must be plain `<a>`** (see `TopicLink` and `SectionLink`), not `<Link>` — Next's own instant hash scroll would fight the glide. Skip-link targets (`main#main-content`, `main#admin-content`) have `tabIndex={-1}`.
- Lenis CSS lives in `app/globals.css` (copied from `lenis/dist/lenis.css`, minus the `.lenis-stopped { overflow: clip }` self-lock and the autoToggle transition — keep in sync on upgrades). Lenis sets `html { height: auto }`, so full-height layouts use `min-h-svh`, not `min-h-full`.
- Scrollable areas that must never be smoothed can opt out with `data-lenis-prevent` (or `-wheel`/`-touch`/`-vertical`/`-horizontal`).
- Verified end to end (19 checks: glide, overlay pause/resume, mid-glide link/back navigation, anchors + header offset + hash + focus, reduced motion, nested scroll, short pages, phone overflow, console) — see Visual verification for the method.

## Visual verification

Pixel work is checked against the Figma by screenshotting a production build: `NEXT_DIST_DIR=.next-check npx next build && NEXT_DIST_DIR=.next-check npx next start -p 3456`, then `puppeteer-core` with the installed Chrome (installed in the session scratchpad, not the project) at 1340px and at 390px with `isMobile` (plain `chrome --headless --window-size` can't go below ~500px wide). The script also reports any element wider than the viewport. Full-page shots above ~16,000 device pixels repeat content (a Chrome limit, not a page bug), so capture the phone page at scale 1. The lead flow can be tested without a real database by pointing `MONGODB_URI` at `mongodb-memory-server`, also from the scratchpad. On Windows, stopping the background `npx next start` task leaves the node child running: free the port by killing the PID whose command line is `next … start -p 3456`.

## Conventions

- Naming: components PascalCase `.tsx`; Next special files lowercase; models `Name.model.ts` exporting `NameModel` via `mongoose.models.X || mongoose.model(...)`; hooks `useX.ts`; emails camelCase functions returning HTML built from `email/_shared.ts` (always `esc()` user input).
- Routes: constants in `routes/*`. Admin: `ADMIN_<ENTITY>_SHOW / _DETAILS(id)`, trash `ADMIN_TRASH_OF(entity)`. New admin page → add constant + `lib/adminSidebarMenu.ts` entry.
- **API route recipe**: `const guard = await requireAdmin(request); if (!guard.ok) return guard.res` → `connectDB()` → Zod `safeParse` (`validationError(error)` returns `{fields}`) → work → `response(success, status, message, data)`; `catch → catchError(error, "friendly message")`. HTTP status always equals `statusCode` (unlike EnergyFlow). Public mutations: `isSameOrigin` + `rateLimit`.
- Resource layout mirrors EnergyFlow: `route.ts` (list), `get/[id]`, `update`, `delete` (PUT `SD` trash / `RSD` restore, DELETE `PD` — **only already-trashed rows**), `export`.
- Soft delete via `deletedAt` (null = live). Escape regex input with `escapeRegex`. Status/notes edits use optimistic concurrency on `updatedAt` (409 → "Reload latest (discard edits)"). Read-state and trash changes use `timestamps: false` so they don't trigger false conflicts.
- Shared vocabularies (inquiry types, statuses, limits) live **only** in `lib/leadConfig.ts`; schemas **only** in `lib/zodSchema.ts` (used by client and server).
- Pure modules (`leadConfig`, `zodSchema`, `safeRedirect`, `csv`, `passwordPolicy`, `generateTicketId`, `format`, `content/home`, `statusPages`, `logo`) use relative `./x.ts` imports so `node --test` can load them; everything else uses `@/`.
- Client fetches go through `lib/apiClient.ts` (`apiFetch` public, `adminFetch` admin — on 401 it clears the cookie and redirects to sign-in with a callback). Admin query keys in `lib/adminQueries.ts`; invalidate those keys after mutations.
- No em dashes in anything people read (page copy, titles, form messages, admin, emails): use a normal dash " - " (the client's decision).
- Comments explain *why*, in full sentences, like EnergyFlow. 4-space indent, double quotes, no semicolons.

## Admin authentication (single owner)

- Sign-in = **password → 6-digit code emailed to the owner** → session.
  - Step 1 (`/api/auth/login`) only succeeds for the email in **`ADMIN_EMAIL`**; any other email gets the same "Incorrect email or password" (bcrypt runs against a dummy hash, so timing matches). It sets a signed **challenge cookie** (10 min, path `/api/auth`).
  - Step 2 (`/api/auth/verify-otp`) requires that cookie — knowing the email is never enough (fixes EnergyFlow's reset-without-OTP hole). Code stored as HMAC bound to the challenge; 5 attempts; consumed atomically; resend has 30 s cooldown, max 3.
  - Session: HS256 JWT (`AUTH_SECRET`) in httpOnly, SameSite=Strict cookie (`__Host-mx_admin` in prod), 12 h. Carries `sessionVersion`; bumping it (password change, "sign out everywhere", CLI) revokes all sessions.
- Two layers for `/admin` and `/auth`: `proxy.ts` = optimistic signature check + redirects (no DB). **`requireAdmin()` in `lib/authentication.ts` = the real check** (DB: account exists, email still equals ADMIN_EMAIL, sessionVersion matches) + same-origin check on mutations. Every admin API route must call it.
- Lockout: 10 wrong passwords → 15 min lock (in DB, survives restarts). Per-IP throttles are in-memory (reset on restart, per instance) — acceptable here, same caveat as EnergyFlow.
- Post-login redirect only accepts `/admin…` paths (`lib/safeRedirect.ts`) — fixes EnergyFlow's open redirect.
- No public sign-up / forgot-password. Account management: `npm run admin -- create | reset-password | set-email | unlock | sign-out-all | status` (needs DB access = trust boundary; refuses a second admin).
- Without SMTP in **development**, sign-in codes are printed to the server console. In **production** a failed send returns 503 (no code is created) — SMTP must work or the owner can't sign in.

## Leads (contact form)

- Public `POST /api/lead`: same-origin only, ≤16 KB body, 5 per IP / 10 min, Zod-cleaned (control/zero-width chars stripped, whitespace collapsed, email lowercased, name must contain a letter in any script), honeypot `website` + `elapsedMs < 2.5 s` → fake success (no write), duplicate (same email + message within 10 min) → returns the original `MX-XXXXXXXX` ref. Owner alert email sent with `after()` (never delays/fails the visitor) with Reply-To = visitor; outcome stored in `notifiedAt` / `notifyError` and shown on the lead page.
- Form (name, organisation, email, message): draft kept in sessionStorage, server field errors mapped inline, reference shown on success. It has no topic field: practice area links (`TopicLink`) add `?for=ai|financial|venture|contact` with `replaceState`, which sets `inquiryType` and `source`; otherwise the lead is `general`. `phone` stays optional in the model and API but the form doesn't ask for it. The fields are transparent, so `autofillClass` hides the browser's pale autofill background; use it on any new field there.
- Admin list: URL-synced search/filters/sort/page (server clamps out-of-range pages), per-page selection (dropped when the page or filters change), bulk read/unread/trash/restore/delete forever, CSV export (selected or filtered, ≤5000 rows, formula-injection safe, UTF-8 BOM), 60 s polling + refetch on focus, unread badge in sidebar.
- Lead page: auto-marks read, status pipeline (New → Contacted → In discussion → Won / Closed) with history, private notes (≤4000), unsaved-changes guard, conflict detection, reply, plus call/WhatsApp when a lead has a phone (`whatsappLink` still assumes +91 for bare 10-digit numbers), trash/restore/purge.

## Commands

- `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm test`
- Build beside a running dev server: `NEXT_DIST_DIR=.next-check npx next build` (PowerShell: `$env:NEXT_DIST_DIR='.next-check'; npm run build`). ESLint/gitignore already ignore `.next-*`.
- First run: copy `.env.example` → `.env.local` (or `.env`), fill it in, then `npm run admin -- create`.

## Env vars (see `.env.example`)

`NEXT_PUBLIC_SITE_URL`, `MONGODB_URI`, `MONGODB_DB_NAME`, `ADMIN_EMAIL`, `AUTH_SECRET` (≥32 chars; rotating it signs everyone out), `NODEMAILER_HOST/PORT/EMAIL/PASSWORD`, `LEAD_NOTIFICATION_EMAIL` (comma list; falls back to ADMIN_EMAIL).

## Open items / decisions to revisit

- **Stand-ins waiting on the client:** the events (the tab shows a line of text until there are some), the "Know more" URL (`leadership.moreHref`; the button hides without it), the four Vision images (tinted reuse of the expertise graphics until then).
- The Irish Tech News card's summary comes from a search listing, because that site blocks automated visits: check it against the article.
- **Copy was transcribed from a screenshot** of the design (the Figma CSS has styles, not text). Proofread against the Figma. To confirm with the client: "Den Haag" in the footer.
- The design has no destinations for "Explore …", the practice links or the pathway "+": they go to the contact form with a topic and to the cards. Add detail pages if the client wants them. "Fintech" and "Sectors" in the nav are mapped to the Financial Services card and #practice by assumption.
- Remote images need `images.remotePatterns` **and** CSP `img-src`; embeds need CSP `frame-src` in `next.config.ts`.
- No visitor auto-reply email (client chose owner-only alerts). Template pattern exists if wanted later.
- If deployed on serverless with heavy abuse, move rate limits to a shared store (Upstash/Redis or Mongo TTL).
- Keep this file updated as features land.
