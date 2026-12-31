# Bébé Bonjour landing

First-party Vite landing for `https://bebebonjour.com`, with dormant local and
synthetic verification clients kept outside the public entrypoint.

## Current production boundary

- The landing presents one product: an announcement page (text, Cedar narration,
  two corrections, 12 months online). It is free during the launch for the first
  50 families (owner, 12/12/2026), then €10 paid once (owner, 13/12/2026; a richer
  product may later sell at a higher price). The page shows « Offert aux 50
  premières familles, puis 10 € » with « En échange, dites-nous ce qui vous a
  manqué »; no struck-through price. No seat counter. Order flow shown to visitors:
  describe → we read the request → we create it (offered) → the announcement arrives.
- `/` is the Muslim family's page (`src/zellige.css`): a zellige panel that is laid piece by piece as
  Amal's announcement plays (`lightByLine` in `src/shared.js`, shared with `/catholique`). The drawing
  sits in `index.html` between the `<!-- zellige -->` marks and is written by `node scripts/zellige.mjs`:
  edit the script, not the SVG. Its motion keeps playing under reduced motion (owner decision). The wall
  light has no CSS blur or mask: both made every frame several times slower.
- `/catholique/index.html` (served at `/catholique`) is the Catholic variant of the home page
  (copy: `bebebonjour-app/docs/annonce-catholique.md`); its player reads the lines from the page
  and takes their `phraseStarts` from `src/catholique.js`. Its order buttons carry
  `?annonce=catholique`, those of the home and name pages `?annonce=musulmane`.
- `/neutre/index.html` (served at `/neutre`) is the version without any religious reference, in French
  only. It names and links no other version; the home page links to it. A paper cot mobile gains a piece
  per line of Camille's announcement, the name on the fourth. The drawing sits between the
  `<!-- mobile -->` marks and is written by `node scripts/mobile.mjs`. Never draw a star, moon, cross,
  bird, fish or arch there. `public/exemple/camille/recit-fr.mp3` is the app's `grave` voice; its line
  starts are in `src/neutre.js`. There is no example page for Camille. Its order buttons carry
  `?annonce=neutre`, which the app must know (`tradition=neutral`) before this page goes online.
- All four public CTAs use `/delivery`. Vercel proxies `/delivery/*` and `/announcements/*` to the owned
  Railway intake at `https://api-production-c9013a1c.up.railway.app`, so the form, order
  links and announcements stay on `bebebonjour.com`. Those pages send their own
  Content-Security-Policy; the landing one excludes them.
- An operator reads every request before any generation. While the app runs with
  `BEBEBONJOUR_PAID_ROUTE_A_ENABLED=false`, `/delivery` serves the free form and the
  final email asks what was missing; turning it back on restores the Stripe
  Checkout path (its amount must then move to €10), and this page's price copy
  must change with it. The order
  form, payment and emails live in the app repository (`bebebonjour-app`), not in
  this landing.
- `/exemple/amal/` is the public example: a static copy of the real Amal
  announcement produced by the generator (Codex text, Cedar voice), with
  `noindex`. It carries no Convex URL or capability token.
- The canonical private Operations console is not a customer-facing status portal
  and must never be linked from the public landing.
- The announcement is a non-indexed shareable capability: anyone with its link
  can view it. Email addresses and review links remain private. Never embed a
  customer capability, review URL, or operator URL in the public landing.
- The optional interest list posts to the same-origin `/interest/subscribe` proxy;
  `/interest/confirm` and `/interest/unsubscribe` also proxy to Railway. The backend
  owns confirmation, unsubscribe and retention; local tests stub the request.
  Its pages send their own CSP. The landing CSP and `/demo` rewrite remain in place;
  unknown routes use the noindex `404.html` rather than a catch-all rewrite.
- `public/robots.txt` points to the build-generated sitemap on `https://www.bebebonjour.com`.
  Each `content/prenoms/*.md` file produces a name page during build and dev; the
  generator also creates `/prenoms/`, same-gender nearby links and JSON-LD. Each
  `content/guides/*.md` file likewise produces `/guides/<slug>/`, listed on `/guides/`;
  all-Arabic paragraphs render right to left (`content/guides-demande.md` holds the
  research notes and is not published). It removes
  obsolete generated pages. `public/llms.txt` describes the service for readers.
  After deploying added pages, run `npm run indexnow` to notify IndexNow.
  Verses come from `content/prenoms/catalog-excerpt.json`, copied from
  `bebebonjour-app` catalog commit `82e2b6a`; Arabic quotes are taken byte-for-byte
  from the excerpt after checking the drafts against it.
  The Amal example, `/demo` and announcements stay out; robots.txt blocks `/demo` and
  `/interest/` but not `/announcements/`, so crawlers can still read their `noindex`.

## Local-only customer flow

Use Node 20.19+ or 22.12+ and install both repositories with `npm ci`.

Start the memory-only API from `../bebebonjour-app`:

```bash
npm run dev:customer-flow
```

Then start this landing:

```bash
npm run dev:local
```

Open `http://127.0.0.1:5173`, use only invented details and an email ending
in `.test`, and stop both processes when finished. The opaque intake token is
kept in tab-scoped `sessionStorage`; it is never placed in a URL. The browser can
create or inspect its own job and request its reusable checkout session, but it
cannot record payment, editorial approval, publication, or delivery.

The TEST-A server uses memory and local adapters only. It sends no provider
request, email, payment, deployment, or production mutation.

## Dormant hosted compatibility client

The excluded compatibility client can target one immutable HTTPS API candidate
without loosening the loopback default. It is not part of the public customer
journey. Configure its exact canonical base URL only for bounded verification:

```bash
VITE_FULFILLMENT_API_BASE_URL=https://bebebonjour-fulfillment.vercel.app/api/customer-flow
```

The canonical hosted base is pinned in executable source. Any other HTTPS value,
including the landing's own origin or an equal operator-provided override, safely
disables the TEST-A client instead of activating a different host.

The hosted API access token is never a Vite variable. The browser asks the
operator for it on the first hosted command, sends it as
`X-Test-A-Access-Token` on every `/v1` request, and retains it in memory only
until the page is reloaded. Never place that token in an environment file,
build command, URL, browser storage, log, or committed asset.

This repository pins Vercel's `Content-Security-Policy` `connect-src` to
`'self'`, the feedback service (see « Feedback button ») and the breakdown sensor
(see « Breakdown sensor »). The dormant client above is excluded from the public entrypoint. It
does not activate a hosted endpoint, deploy, publish, send customer email, or
permit live payment.

## Verification

```bash
npm ci
npm run verify
npm ls vite postcss esbuild
```

The approved narrow remediation resolves exactly to Vite 6.4.6, PostCSS 8.5.26,
and esbuild 0.25.12.

## Synthetic workflow demo

`/demo` is a static, unmistakably synthetic playback of the canonical TEST-A
workflow. It accepts only the two built-in fictional profiles, performs no provider
or analytics request, and offers a one-click deterministic reset. Its bundled
manifest and announcement pages are generated by the sibling app repository:

```bash
cd ../bebebonjour-app
NODE_NO_WARNINGS=1 npm run demo:export -- ../bebebonjour-landing/public/demo
```

The committed artifact keeps both `/demo/announcements/amal/fr/` and
`/demo/announcements/bayane/fr/` reachable. `/demo` is not linked from the landing.

## Feedback button

`widget.js` from havesome-feedback (project `bebebonjour`; attributes in
`feedback-loop/docs/platform.md`) lets a parent say what is missing. The tag sits in
`index.html`, in the `shell` template of `scripts/prenoms.mjs` (names and guides) and in
the Amal example. Never add it to `/delivery`, `/announcements/`, `/interest/` or `/demo`:
it sends the page address, which can be a private link, and the demo contacts no service.

- The CSP opens `script-src`, `connect-src` and `frame-src` to that origin.
  Turnstile runs inside the service's own iframe, so it needs no opening here.
- On the home page, `src/main.js` takes the round button off the page while it would
  cover the player or a button. The Amal example has its own text button under the
  player (`data-launcher="none"`), so no message pops out during the story.
- `/confidentialite/` says what the button sends and what it stores in the browser
  (`localStorage`, `havesome-feedback:prompt:bebebonjour`). Update it with the widget.

## Breakdown sensor

`f.js` from hermes-signals (product `bebebonjour`; contract in
`hermes-signals/docs/collecteur.md`) reports JavaScript errors, failed requests and
missing pages. It sends only values from a fixed list (page pattern, error type), with no
cookie or browser storage. The tag sits in `index.html`, in the `shell` template of
`scripts/prenoms.mjs` and in `public/404.html`. Never add it to `/demo`, which contacts
no service.

- The CSP opens `script-src` and `connect-src` to its origin.
- `src/main.js` reports `step` / `inscription` when the mailing-list signup fails on the
  server or the network, not when the address is refused or the hourly limit is reached.
- A new page pattern or label must first be added to `rules` in hermes-signals; otherwise
  it arrives as « autre ».
- `/confidentialite/` says what it sends and where it runs. Update it with the tag.

## Fonts

Newsreader and Instrument Sans (OFL) are self-hosted in `public/fonts/`. The proxied
`/delivery` pages load the same files from `/fonts/`, so keep those paths stable.

## Deployment

A push deploys nothing (`git.deploymentEnabled` in `vercel.json`). This page goes online with the API,
when Zacaria publishes from Pilotage. After a merge into `master`:

1. Put the new `master` commit in `landing` of `bebebonjour-app/pilotage.json` and merge that.
2. Run the preview and check https://bebebonjour-apercu.vercel.app on desktop and mobile
   (`bebebonjour-app/LIVE_SETUP.md`, Deployment). There, `/delivery` uses the staging API.

`/version.txt` names the commit of `bebebonjour-app` online. It is written during deployment.
