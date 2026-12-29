# Jälkikiristys.fi migration — backend assessment

## What the SingleFile capture actually is
It's a React app (Tailwind + shadcn/ui, hosted on the "base44" builder) that was
rendered once in headless Chrome and saved as frozen DOM. Important consequence:
**every `<script>` tag is empty** — there is zero client-side logic in these
files. No routing, no form submission, no map interactivity, no language
switching, nothing. What you have is a very accurate *visual* reference
(real Tailwind classes, real CSS custom properties, real fonts/colors), not a
functioning site. I stripped base44's analytics meta tags and the lockdown CSP
SingleFile injects (`default-src 'none'; form-action 'none'` — this alone
would block every fetch/form submit) and dropped `TODO`/`MISSING`/`NOTE`
comments at every spot below, inline in the files.

## Design tokens recovered (reliable — these came straight out of the real CSS)
- Headings: `Overpass` (font-black, uppercase), body: `Inter`
- `--primary: 0 63% 51%` (the red), `--accent: 42 100% 50%` (gold, used somewhere I haven't located)
- Dark theme is **not** a `.dark` class toggle — it's an explicit `bg-foreground text-white` wrapper div
- Logo is 3 nested `<span>`s with `clip-path: polygon(...)` for the cut corners, not a single CSS shape
- Language switcher renders real inline SVG flags (not emoji)

## Server/API-dependent features, ranked easiest → hardest

**1. Analytics — trivial.** Just swap in Plausible/GA/PostHog. No dependency on old platform data.

**2. Status lookup (`tilaus.html`) — easy.** One endpoint: `POST /api/orders/lookup {plate, phone} → {status, installer_name?, completed_at?}`. Main risk is that plate+phone is guessable, so rate-limit it hard. No result/error UI was ever captured (the form was never submitted during capture), so that UI needs designing from scratch.

**3. Order submission (`tilaa.html`) — moderate, and the biggest content gap.** The actual vehicle form (make/model/color/plate/phone) and the "no lock bolts, continue" checkbox only render *after* a user interaction, so the static capture **never saw them at all**. I don't have their real markup. You'll either need to re-run SingleFile after ticking that box live, or rebuild the form from the copy I already reconstructed in the earlier draft I built in this chat. Same gap for the mobile/drive-in tab toggle and the live map (the map tiles are frozen base64 PNGs — no pan, zoom, click-to-pin, or geolocation; you're reinitializing Leaflet/Mapbox from scratch).

**4. Drive-in point hours/open-closed — easy-moderate.** Small table + a way for someone to toggle hours; no reference UI for an admin view was captured.

**5. Installer login + tool (`asentaja.html`) — hardest, biggest unknown.** This page is entirely base44's hosted auth gate: email/password, "Continue with Google" OAuth, `/forgot-password`, `/register`, all same-origin on the old domain. None of that infrastructure transfers — you need a real auth provider (Supabase/Auth0/Clerk, or rolled-by-hand sessions) plus your own Google OAuth app. **Nothing behind the login was ever captured** (snapshot was logged out), so the entire installer dashboard — whatever lets them see jobs, mark them done, upload the "video proof" — has no visual reference at all. Get a screen recording or screenshots from someone with installer access, or ask the client directly; don't let whoever's rebuilding this guess at it.

**6. Video proof of work + partner/"kumppani" discount pricing — unknown, needs a client conversation.** Both are mentioned in the copy ("saat videotodisteen", discounted kumppani pricing) but neither has any visible UI in what was captured — no upload control, no discount-code field, no partner login. These might live behind the installer tool or a separate flow that was never captured. Don't guess at the business logic here (e.g. how "kumppani" status is granted) — confirm it with whoever owns the business requirements before building anything.

## Recommendation
Treat these HTML files as a **design reference**, not a source you hand-edit into a production site — the markup is machine-generated, deeply nested Tailwind soup that's painful to maintain by hand. Have the dev rebuild each page as clean components, using these files (and the CSS variables/fonts) purely to match colors, spacing and typography, then wire up the endpoints above.

## Code quality of the captured markup itself
This wasn't hand-written by base44's AI so much as *emitted* by a React+Tailwind build — it's not meant to be read or maintained as-is, but what's there is decent: consistent design tokens via CSS custom properties, correctly labeled form inputs (`<label for=…>`), `aria-label`/`aria-pressed`/`aria-current` used properly on the toggle and nav controls, and a real (if over-engineered) clip-path logo rather than an image. The downside is exactly what you'd expect from compiled Tailwind: wall-to-wall utility classes, zero semantic class names, and heavy nesting (`<span><span><span>` for the logo alone) — fine for a generator to produce, painful for a human to hand-edit. Keep it as the visual spec; don't try to patch features into it long-term.

## demo-mode.js — temporary stand-in, delete once real endpoints exist
I added `demo-mode.js` (linked at the bottom of all four pages) so the site isn't dead on arrival before a backend exists:
- Replaces the frozen map tiles in `tilaa.html` with a real, clickable Leaflet map (OpenStreetMap tiles).
- Reconstructs the vehicle order form (make/model/color/plate/phone) that was never captured, gated behind the "no lock bolts" checkbox, matching the page's existing `eyebrow`/`field`/`plate`/`btn-signal` classes.
- Wires up the status-lookup form and the installer login form to show mock/fake responses.
- Shows a small "DEMO-TILA" banner at the top of every page so nobody mistakes this for live behavior.
- All three `CONFIG` endpoints (`orderEndpoint`, `lookupEndpoint`, `loginEndpoint`) are `null` right now, which triggers the mock path. Fill them in once real endpoints exist, then delete this file and its `<script>` tag entirely — it's explicitly commented as throwaway.

This is **not** reverse-engineered from the real site; I don't have the original JS. It's a plausible placeholder so the demo is clickable, nothing more.

## Deploying this on GitHub (as a real static site)
1. Create a new GitHub repo, add these five files at the repo root (`index.html`, `tilaa.html`, `tilaus.html`, `asentaja.html`, `demo-mode.js`; keep `HANDOFF.md` too, it's harmless as repo docs).
2. Repo Settings → Pages → Source → "Deploy from a branch" → branch `main`, folder `/ (root)`. GitHub will serve it at `https://<username>.github.io/<repo>/` within a minute or two.
3. For your own domain (e.g. the real `jälkikiristys.fi` once you control its DNS): add a `CNAME` file at the repo root containing just the domain, then at your DNS provider add either an `ALIAS`/`ANAME` record (apex domain) or a `CNAME` record (for a `www` subdomain) pointing at `<username>.github.io`. GitHub Pages issues a free HTTPS certificate automatically once DNS resolves — check the "Enforce HTTPS" box in Pages settings once it's available.
4. Internal links between pages are already relative (`tilaa.html`, `tilaus.html`, etc.) rather than pointing at the old domain, so navigation works correctly wherever this ends up hosted — same repo, a different custom domain, a subdirectory, doesn't matter.
5. One real gotcha: GitHub Pages serves everything over plain HTTP(S) with no server-side logic at all (it's static hosting only) — so the moment you wire up real order/login endpoints, they need to live on a separate backend (a small Node/Python API, or a BaaS like Supabase) that these pages call over `fetch()`. GitHub Pages itself can never run that part.
