# Globe Journey

A scroll-driven 3D Earth landing page. As you scroll, one camera travels a single timeline: the sun rises over the Earth's edge, the globe turns to tour eight cities, arcs branch out from London, the night side lights up, and the camera pulls back past the Moon.

The page is a design study for **Meridian Outreach**, a fictional agency that runs public campaigns through local teams. The same engine ships as the `globe_journey` Drupal module, where editors build the journey from paragraphs.

## What's on the page

| Chapter | Scene preset | What happens |
|---|---|---|
| Hero | `dawn` | Sunrise over the Earth's edge, night lights below, lens flare on the sun |
| Where we work | `region` | The globe turns to each city as its card reaches the middle of the screen; pins rise. Each card has a photo and the city's live local time |
| How it spreads | `arcs` | Arcs launch from the origin city to every other city, in waves |
| Impact | `night` | The sun goes behind the Earth and the city lights come up; one figure counts up |
| Contact | `moon` | The camera pulls back past the Moon; a demo form (it sends nothing) |

Other details: a seeded starfield with a faint Milky Way band, a satellite cursor, a scroll hint, a progress rail, and a layout that widens and enlarges its type on very wide screens so the text stays next to the globe.

## How it works

- **The DOM is the only input.** The engine reads `data-gj-*` attributes on plain HTML (chapters, presets, globe side, cities with lat/lon and time zone, stats). The standalone `index.html` and the Drupal templates print the same markup, so one engine runs both.
- **One canvas, one camera, one master timeline** (GSAP ScrollTrigger). Chapters pick a preset; the engine eases between them.
- **All content is HTML; the canvas is decoration** (`aria-hidden`). Reduced motion swaps camera travel for fades and stops drift, counters and draw-ins.
- **Quality tiers.** Phones and slow devices get smaller textures, fewer stars and a pixel budget. No WebGL, a lost context or a failed texture falls back to a still image of the hero.
- Colours live once as CSS custom properties (`src/ui/tokens.css`); the 3D scene reads them at start-up, so CSS and WebGL can't drift.

## Tech

three.js 0.187 · GSAP 3.15.1 (ScrollTrigger) · Vite 8 · plain JavaScript · Bun · fonts from `@fontsource` (Newsreader, Hanken Grotesk).

## Run it

```bash
bun install
bun run dev        # http://localhost:5173  (add ?debug for frame timings and scene numbers)
bun test           # unit tests (contract parsing, presets, maths, the morning clock, ...)
bun run build      # dist/ plus a JS size report (fails over 300 KB gzipped)
bun run preview    # serve the built dist/
```

`bun run textures` re-fetches the NASA source images and rebuilds the WebP textures (needs ffmpeg). The built textures are already in `public/textures/`.

## Deploy to Vercel

The repo is ready to import as-is.

1. In Vercel, **Add New → Project** and import `alanyurisevic/globe-landing`.
2. Leave the settings alone: `vercel.json` sets the framework (Vite), `bun install`, `bun run build` and the `dist` output.
3. Deploy.

`vercel.json` also caches the hashed bundle for a year and the textures and photos for a week.

**It deploys hidden from search engines.** Every response carries `X-Robots-Tag: noindex`, `index.html` has a `robots` meta tag, and `public/robots.txt` disallows everything. To go public, remove all three. Social share tags point at `/og.jpg`; once the site has its final domain, make `og:image` an absolute URL so every platform picks it up.

## Drupal module

`bun run build:drupal` builds one IIFE and one CSS file (GSAP left out; Drupal gets it from the annnimate library) into `dist/drupal/`. `bun scripts/sync-drupal.ts` copies that build and the textures into the `globe_journey` module in the aisandbox2 site. The module never edits these files; rebuild and re-sync instead.

## Project files

| File | What it holds |
|---|---|
| `DESIGN-MAP.md` | Design source of truth: tokens, type, breakpoints, presets, component states |
| `PLANS/globe-journey.md` | The build plan and its decisions table |
| `STATE/CURRENT.md` | Where the project stands, flagged decisions |
| `AGENTS.md` | Conventions for AI agents working here |
| `CREDITS.md` | Every outside asset with its source and licence |

## Credits

- Earth and Moon imagery: NASA Visible Earth (Blue Marble), NASA Black Marble, NASA SVS CGI Moon Kit. Public domain, used as imagery only with no implied endorsement.
- City photographs: Wikimedia Commons, CC BY and CC BY-SA, credited by author in the page footer and in `CREDITS.md`. They are stand-ins for a client's own photography.
- Fonts: Newsreader and Hanken Grotesk, SIL Open Font License.

All code and copy are original. Meridian Outreach and its campaigns are made up.
