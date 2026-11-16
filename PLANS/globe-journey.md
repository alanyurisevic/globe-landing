# Plan: Globe Journey — 3D Earth landing page

**Status:** In progress: Steps 0–8 built; Checkpoint C (Drupal review + push to Pantheon dev) pending.
**Created:** 2026-11-11
**Author:** Alan + PlanForge (Aria)
**Project:** `~/code/globe-landing` (standalone) → `~/aisandbox2` in WSL (Drupal module)

---

## Discovery

**What:** A landing page for a fictional global outreach agency, built around one scroll-driven 3D Earth that acts out "one day around the world": dawn hero, regions, spreading arcs, the night side, and a pull-back past the Moon.

**For whom:** Avoq, as a portfolio and pitch piece showing what we can build in 3D. Then it becomes a reusable Drupal component in aisandbox2.

**Problem:** We have no 3D, WebGL-based work to show clients, and no repeatable way to build it on our CMS platforms. This page is both the showcase and the pattern.

**v0.1 wedge:** The standalone hero (Earth, atmosphere, stars, sunrise), checked on desktop *and* Alan's phone. If that isn't premium and smooth, nothing else matters.

**Out of scope:**
- Copying the "Pale" reference page: no code, copy, layout or images from it or any other site
- A real agency brand, real client copy, or a Figma design (see D-17)
- Free-form camera editing in the Drupal admin (editors pick presets only)
- More than one Globe Journey per page (a second root renders as static content; D-20)
- Sound, a CMS-driven 3D model library, WebGPU, React / React Three Fiber
- Translation, analytics, a working contact-form backend (standalone form is markup only; in Drupal the CTA links to a contact page)
- Deploying to Pantheon or any public host

**Constraints:**
- Plain JavaScript ES modules + three.js (bundled ESM) + GSAP **3.15.1** + ScrollTrigger, built with Vite, run with **bun** (never npm/npx)
- Textures from NASA public-domain sources only, credited on the page
- Must drop into Drupal 11 (aisandbox2, Bootstrap 5 subtheme, ddev in WSL) without a rewrite
- Text is white; accents dawn amber and atmosphere blue (tokens in `DESIGN-MAP.md`; was purple and yellow until the 2026-11-16 taste pass)
- Verification in real Chrome via Interceptor, never Playwright

**Interacts with:**
- aisandbox2: `web/modules/custom/annnimate` (registers `annnimate/gsap` and `annnimate/scrolltrigger` from vendored GSAP 3.15.1; also a deprecated three r160 UMD build that `globe_journey` must never attach), `web/modules/custom/scroll_sequence` (module pattern to copy: SDC + recipes + bun tests; also the frame-sequence fallback), theme `aisandbox2` (Bootstrap smooth scroll off because it breaks ScrollTrigger)
- NASA Visible Earth / Black Marble / SVS CGI Moon Kit downloads
- Host tools: ffmpeg 8.1.1 and bun on Windows (verified 2026-11-11)

**Riskiest part:** A premium-looking hero that also stays smooth on a phone. Both are tested in Step 1, not at the end.

### Definition of done (each row has a check)

| # | Done means | Check |
|---|---|---|
| D1 | The dawn hero looks premium and meets the "3D look targets" in `DESIGN-MAP.md` | Alan approves at Checkpoint A from a live view at 1440×900 and on his phone; each look target ticked against a screenshot |
| D2 | Five chapters play in order on scroll, down and up, and each lands its preset scene | `?debug` readout at each chapter's start, middle and end, scrolling down then up, matches the numeric preset table in `DESIGN-MAP.md` (camera within 2% of distance, rotation within 2°, sun angle within 2°); screenshots saved as baselines |
| D3 | City lights show only on the night side, fading across the day/night line | Unit test of the blend function at sun-facing, terminator and dark-side normals + Night chapter screenshot |
| D4 | Smooth on desktop: median frame ≤ 17 ms and 95th percentile ≤ 25 ms over one full scroll, no long task > 100 ms after load | Chrome performance trace via Interceptor on Alan's PC, warm cache; numbers recorded in `STATE/CURRENT.md` |
| D5 | Smooth on phones: on the Galaxy Z Fold 7 (Chrome, folded and unfolded) and the iPhone 17 (Safari), 95th percentile frame ≤ 40 ms (≥ 25 fps worst case) after 60 s of continuous scrolling, no WebGL context loss | Alan checks on both phones once the site is on the dev environment (no USB or LAN phone debugging, Alan 2026-11-11). Until then, Chrome phone-size views only, which can't measure a phone GPU, so D5 stays open until that check |
| D6 | Light enough: standalone JS ≤ 300 KB gz (three + GSAP + engine); Drupal engine file ≤ 250 KB gz (GSAP excluded); textures within the per-file budgets in `DESIGN-MAP.md`; headline visible before any texture loads; no layout shift from the canvas | `bun run build` size report; network log per tier; screenshot with network throttled to Slow 4G showing the headline; CLS from the trace = 0 |
| D7 | Readable everywhere: every text block keeps ≥ 4.5:1 (≥ 3:1 for text ≥ 24 px) against the *rendered* pixels behind it | `scripts/contrast-sample.ts`: screenshots at each chapter's start/middle/end across the viewport matrix; samples the brightest 5% of pixels behind each text block's rect; fails below threshold |
| D8 | Works without motion, WebGL or JS: reduced motion stops camera travel, parallax, twinkle, pin pulse and counters (values shown final); no WebGL shows a still image; no JS shows all content | Interceptor runs with reduced-motion emulated, WebGL disabled, and JS disabled; screenshots of each |
| D9 | Editors build the journey in Drupal from paragraphs alone: reordering, adding or deleting chapters changes the globe journey, and every word inside the journey comes from a field | Build the demo page in the admin, reorder two chapters, delete one, screenshot before and after; grep Twig for literal copy (none allowed); nav is a Drupal menu, contact is a link (out of the journey's scope) |
| D10 | Original and licensed: no copied site code, copy or creative assets; open-source dependencies listed with licences; NASA credits present with exact source URLs | `CREDITS.md` lists every texture (URL, file name, date accessed, conversion settings) and every dependency licence; credits line renders in the footer |
| D11 | Survives real browsing: resize, orientation change, reload mid-page, back/forward (bfcache), tab switch, texture failure and WebGL context loss all recover to the correct scene | Interceptor script runs each event and screenshots the result; context loss forced with `WEBGL_lose_context`; a texture URL forced to 404 |

### Stop or rethink if

1. The hero misses Alan's bar after two full iterations at Checkpoint A. Rethink: Fallback F (pre-rendered frames through `scroll_sequence`). Alan decides.
2. Alan's phone misses D5 on the `low` tier at Checkpoint A. Rethink before building more scenes: KTX2 textures (X-1), or Fallback F on phones only. Alan decides.
3. The engine can't be driven from the DOM contract alone, meaning Drupal would need its own fork of the engine. Aria flags it, Alan decides.
4. This eats time needed for a real client project. Alan decides.

---

## Delivery phases

The red team called the first estimate optimistic, and it was. Revised AI-paced estimate: **16–24 hours of build across 4–6 sessions**, plus Alan's review time.

| Phase | Steps | Ends with |
|---|---|---|
| v0.1 Hero proof | 0, 1 | Checkpoint A (desktop + phone) |
| v0.2 Full journey | 2–6 | Checkpoint B |
| v0.3 Resilience and performance | 7 | D4–D8, D11 pass |
| v0.4 Drupal | 8, 9 | Checkpoint C |

---

## Implementation Order

### Step 0 — Scaffold, assets, budgets
- **Scope:** `git init`; Vite + bun project with pinned versions (three exact version, gsap 3.15.1); folders (`src/engine`, `src/scene`, `src/ui`, `public/textures`, `tests`, `scripts`); `scripts/fetch-textures.ts` downloads the NASA sources once, records exact URLs and file names in `CREDITS.md`, and makes WebP tiers with ffmpeg at the quality settings in `DESIGN-MAP.md`; `scripts/check-tools.ts` confirms bun and ffmpeg; a size-report script; GPU-memory estimate per tier (width × height × 4 × 1.33 for mips) printed with the size report.
- **Outputs:** `bun run dev` serves an empty canvas; texture tiers on disk; `CREDITS.md`.
- **Dependencies:** none.
- **Acceptance:** every texture exists at each tier within its per-file byte budget (D6, D10); GPU estimate for the `low` tier ≤ 64 MB.
- **Test approach:** `bun test` checks the texture manifest against files and budgets.
- **Size:** < 2 hr.

### Step 1 — The dawn hero + phone spike (Checkpoint A)
- **Scope:** Earth day/night shader (day, night lights, ocean shine from the water mask, soft terminator); cloud sphere (`high` only); atmosphere rim; seeded starfield with twinkle and cursor parallax; sun (directional light + additive glow in yellow); dawn composition; hero HTML server-rendered in `index.html` over a scrim; both tiers working (D-9), with `low` forced at ≤ 991 px from the start; `?debug` frame stats (median, p95, context-loss count).
- **Outputs:** `src/scene/earth.js`, `atmosphere.js`, `stars.js`, `sun.js`, `src/engine/tiers.js`, `debug.js`; hero section.
- **Dependencies:** Step 0.
- **Acceptance:** D1; D3 unit test; D5 for the hero on Alan's phone (60 s); D7 for the hero.
- **Test approach:** unit tests for `latLonToVector3`, terminator blend, seeded star generator (same seed → same stars); Interceptor screenshots at 1440×900 and 390×844; parallax scrub; phone run over the LAN (`vite --host`).
- **Size:** < 1 day. **CHECKPOINT A: Alan reviews the hero on desktop and on his phone before anything else is built.**

### Step 2 — Scroll engine and the versioned DOM contract
- **Scope:** Contract v1 (D-4) parsed and validated by `contract.js`; problems listed in `?debug` and as console warnings, never thrown. The engine builds one GSAP master timeline from the preset table (`presets.js`, numbers mirrored in `DESIGN-MAP.md`) and scrubs it with one ScrollTrigger. Init waits for fonts and layout, sets `history.scrollRestoration = "manual"` only during setup, calls `ScrollTrigger.refresh()`, then seeks the timeline to the current scroll so a mid-page reload lands on the right scene. Placeholder copy for all five chapters.
- **Outputs:** `src/engine/journey.js`, `presets.js`, `contract.js`; `README.md` documents contract v1.
- **Dependencies:** Step 1.
- **Acceptance:** D2 (camera, rotation, sun); reordering two sections in `index.html` reorders the journey with no code change; reload at the Night chapter lands on the Night scene.
- **Test approach:** unit tests for `contract.js` (valid; missing required attributes; unknown preset → `orbit`; duplicate IDs; wrong version) and the keyframe builder; Interceptor scrub down and up; reload test.
- **Size:** < 1 day.

### Step 3 — Where we work: region focus, pins, cards
- **Scope:** `region` preset turns the globe to the centre of its cities. Each city is one element carrying its own pin data *and* its card (D-4: `data-gj-city-id`, lat, lon), so cards and pins can't drift out of sync. Pins rise when the chapter enters; the card nearest the viewport centre marks its pin active (yellow). Cards are ordinary HTML.
- **Dependencies:** Step 2.
- **Acceptance:** D2 (globe faces the cities' centre within 5°); pins sit on the right cities (spot-check against the day texture); reordering cities in the HTML changes nothing but card order.
- **Test approach:** unit test for region centring (lat/lon set → rotation); screenshots.
- **Size:** < 2 hr.

### Step 4 — How it spreads: branching arcs
- **Scope:** Arcs launch from the chapter's origin city (`data-gj-arc-origin` = a city ID) to every city in the page's region chapter, in waves ordered by distance. Each arc is a curve lifted in proportion to distance, drawn in over scroll progress, purple to yellow at the tip.
- **Dependencies:** Step 3.
- **Acceptance:** D2; arcs draw in on scroll down and retract on scroll up; an origin ID that doesn't exist logs a contract warning and skips arcs.
- **Test approach:** unit tests for arc geometry (endpoints on the sphere, apex ∝ distance, never below the surface); frame scrub.
- **Size:** < 2 hr.

### Step 5 — Impact: the night side and stats
- **Scope:** `night` preset swings the sun behind the Earth; city lights ramp up; stat counters count up when the chapter enters. Final values are in the HTML from the start (screen readers and no-JS see them); the animation only runs visually, with `aria-hidden` on the animated copy and no live region.
- **Dependencies:** Step 4.
- **Acceptance:** D3 screenshot; counters land on the exact DOM value and don't restart when scrolling back and forth.
- **Test approach:** unit test for the counter formatter; screenshot + scrub; screen-reader text check via the accessibility tree.
- **Size:** < 2 hr.

### Step 6 — Moon pull-back, CTA, nav, footer (Checkpoint B)
- **Scope:** `moon` preset pulls the camera past the Moon; CTA headline, buttons and labelled contact form markup (states per `DESIGN-MAP.md`); nav (logo, anchors, CTA, mobile menu); footer with NASA credits.
- **Dependencies:** Step 5.
- **Acceptance:** D2 end to end for all five chapters; D10 credits line renders; form fields have labels and error text tied with `aria-describedby`.
- **Test approach:** full scrub, down and up, at 1440×900 and 390×844; keyboard pass through nav, buttons and form.
- **Size:** < 2 hr. **CHECKPOINT B: Alan reviews the whole journey on desktop and on his phone.**

### Step 7 — Resilience, performance, fallbacks
- **Scope:** Engine `destroy()` that disposes geometries, materials, textures, listeners, the timeline and its ScrollTrigger; `webglcontextlost/restored` handling (rebuild scene, re-seek); texture `onError` → keep the still image for that layer; `ResizeObserver` + `visualViewport` resize, debounced, then `ScrollTrigger.refresh()` and re-seek; `pageshow` with `persisted` → re-seek; pause rendering when the tab is hidden or the canvas is off screen; canvas sized with `lvh` so iOS toolbars don't cause a resize every scroll; reduced-motion mode (D8 list); no-WebGL still image; texture loading order (HTML and stars first, Earth fades in); low tier drops `backdrop-filter`.
- **Dependencies:** Step 6.
- **Acceptance:** D4, D5 (full journey), D6, D7 across the full viewport matrix, D8, D11; 20 init/destroy cycles leave `renderer.info.memory` at its starting counts.
- **Test approach:** performance trace; network log per tier; event script for D11; init/destroy loop test in the browser; phone run.
- **Size:** < 1 day.

### Step 8 — Drupal module `globe_journey` (Checkpoint C)
- **Scope:** New module in aisandbox2 modelled on `scroll_sequence`: SDC component rendering contract v1; recipe creating the paragraph types (D-14) with required fields, help text, preset descriptions, lat/lon range validation and max lengths; Twig prints fields only (first chapter heading renders as H1, the rest as H2); a Drupal behavior using `once('globe-journey')` that creates one engine instance per root and calls `destroy()` on detach (BigPipe and AJAX safe); library declares `annnimate/gsap` + `annnimate/scrolltrigger` as dependencies and asserts `gsap.version === "3.15.1"` in `?debug`; never attaches annnimate's three; textures shipped in the module; a demo page built only through the admin.
- **Inputs:** `dist/drupal/globe-journey.js` copied in by `scripts/sync-drupal.ts` (D-15).
- **Dependencies:** Step 7; Alan's go-ahead at Checkpoint B.
- **Acceptance:** D9; D2, D7 and D11 re-checked on the Drupal page, logged in (admin toolbar visible) and logged out; recipe applies twice cleanly.
- **Test approach:** `ddev drush recipe` twice; Interceptor screenshots; reorder/delete test; Twig grep; a second journey on one page renders static with a warning.
- **Size:** < 1 day. **CHECKPOINT C: Alan reviews the editor experience and demo page before anything is committed in aisandbox2.**

### Step 9 — Docs and handoff
- **Scope:** README for the standalone project and the module (adding a chapter, the preset list, contract v1, tiers, credits); one pointer line in aisandbox2 `CLAUDE.md`; `STATE/CURRENT.md` closed out.
- **Dependencies:** Step 8.
- **Acceptance:** the README alone is enough to add a sixth chapter (dry-run by reading it cold in a fresh session).
- **Size:** < 2 hr.

### Fallback F — Pre-rendered frames (built only if a stop condition fires)
- **Scope:** Because the engine is driven by one timeline, it can step that timeline frame by frame and save each frame. `scripts/render-frames.ts` drives the dev page in real Chrome, steps 0→1 in 240 frames, saves PNGs at 1280×720 (phones) and 1920×1080, and feeds them to `scroll_sequence`'s existing packager. Drupal switches by tier: `low` gets the `scroll_sequence` paragraph instead of the live canvas.
- **Trigger:** Stop condition 1 or 2. Not built otherwise.
- **Size:** < 1 day.

---

## Decisions (frontloaded)

| # | Decision | Choice | Alternatives | Why |
|---|---|---|---|---|
| D-1 | Framework | Plain JS ES modules + three.js (exact version pinned at Step 0, bundled ESM) + GSAP 3.15.1 + ScrollTrigger, bundled with Vite | React Three Fiber; Spline | Drops into Drupal/Webflow with no runtime framework; GSAP version matches annnimate's |
| D-2 | Canvas placement | One `position: fixed` canvas, sized in `lvh`, behind all chapters; HTML scrolls over it | One canvas per section | One scene, one camera, one timeline |
| D-3 | Scroll model | One master timeline, one segment per chapter, scrubbed by one ScrollTrigger (`scrub: 1`) over the journey | One trigger per chapter | Can't disagree with itself on scroll-up; reorder = rebuild |
| D-4 | DOM contract v1 | Root `[data-gj-root][data-gj-version="1"]` with `data-gj-seed`, `data-gj-moon`; chapters `section[data-gj-chapter][data-gj-id][data-gj-preset]`; cities `[data-gj-city][data-gj-city-id][data-gj-lat][data-gj-lon]` (the element *is* the card); arcs chapter `data-gj-arc-origin="<city-id>"`; stats `[data-gj-stat][data-gj-value][data-gj-suffix]`. Missing or bad values → warning + safe default, never a crash. Future fields only add attributes; breaking changes bump the version | JSON in a script tag | Twig emits attributes straight from fields; same HTML in both builds; versioned for v0.2+ |
| D-5 | Presets | `dawn`, `region`, `arcs`, `night`, `moon`, plus `orbit` fallback; numeric targets in `DESIGN-MAP.md`. New presets register in `presets.js` by name; no other file changes | Free camera keyframes | Editors can't break the camera; one table to tune; clear extension path |
| D-6 | Textures | NASA Blue Marble Next Generation (day), Black Marble 2016 (night lights), Blue Marble land/water mask, Blue Marble clouds, SVS CGI Moon Kit; exact URLs recorded in Step 0 | Paid packs | Public domain, credited |
| D-7 | Texture format | WebP tiers with per-file budgets (`DESIGN-MAP.md`); `high` tier 4096×2048 day/night, `low` 2048×1024; GPU estimate checked at Step 0 | KTX2 now | Simple toolchain; KTX2 decided at Checkpoint A if the phone fails (X-1) |
| D-8 | Stars | Seeded procedural `Points` (4,000 `high` / 1,500 `low`), twinkle in the shader, cursor parallax ≤ 1.5° | Star skybox texture | Crisp at any DPR, cheap, and repeatable screenshots |
| D-9 | Tiers | `high` (≥ 992 px and ≥ 6 cores: DPR cap 1.75, clouds, blur on cards); `low` (everything else: DPR cap 1.25, low textures, no clouds, no `backdrop-filter`). A 2 s fps probe can drop `high`→`low` (median < 45 fps); phones start on `low`, never probed down from `high` | Three tiers | Two tiers are enough to test |
| D-10 | Fallbacks | No WebGL → still WebP of the dawn hero rendered from the engine at build time; no JS → all content readable; reduced motion → per-chapter scenes swap with no travel, and parallax, twinkle, pin pulse and counters stop | Ignore | D8 |
| D-11 | Mobile layout | ≤ 991 px: globe centred behind text, stronger scrim; ≥ 992 px: text column left (max 520 px), globe right | Same layout scaled | Alan's usual 991/992 cut |
| D-12 | Colours and type | `DESIGN-MAP.md`: white text; dawn amber and atmosphere-blue accents taken from the scene, no violet; errors use their own colour plus an icon and text. Fonts: Newsreader + Hanken Grotesk from `@fontsource` (OFL), `font-display: swap`. Revised 2026-11-16 by Alan (taste-skill pass; was purple + yellow, Space Grotesk + Inter) | Avoq Typekit fonts | Placeholder brand; licence-clean |
| D-13 | Case cards | Plain HTML in the chapter column; the city element is both card and pin data | Cards projected onto pins | Simple, accessible, readable on phones |
| D-14 | Drupal structure | `globe_journey` (seed, moon on/off, credit text, `field_gj_chapters`) → `gj_chapter` (ID, eyebrow, heading [required], body, up to 2 CTA links, preset [required], arc origin city ID) → nested `gj_city` (city ID, name, lat [-90..90], lon [-180..180], card title, card text) and `gj_stat` (value, suffix, label). Nav is a Drupal menu, footer is the theme's footer region, the contact form is a link to a contact page | Theme-only templates; Layout Builder | Every word inside the journey is a field; nav/footer follow Alan's "menus, not paragraphs" rule |
| D-15 | Shared engine | Source in `~/code/globe-landing/src`; Vite builds `dist/globe-journey.js` (GSAP bundled) and `dist/drupal/globe-journey.js` (GSAP external via `window.gsap`/`window.ScrollTrigger`); `scripts/sync-drupal.ts` copies the Drupal file into the module | Duplicate source in Drupal | One engine, no drift |
| D-16 | Repo | Local git in `~/code/globe-landing`, commit per step; no remote, no push unless Alan asks | GitHub repo now | Nothing public |
| D-17 | Design source | No Figma. `DESIGN-MAP.md` is authoritative until a Figma handoff exists; a later Figma lands as an explicit diff to this file, reviewed by Alan | Wait for Figma | Alan's call; avoids silent invalidation |
| D-18 | Placeholder brand | "Meridian Outreach", invented copy, no real client names | — | Alan: placeholders |
| D-19 | Test tools | `bun test` for logic; Interceptor for screenshots, scrubs, traces, event scripts | Vitest; Playwright | System rules |
| D-20 | Instances | One Globe Journey per page. Engine instances are scoped to their root (no global selectors) so a second root can't break the first; it renders as static content with a warning | Full multi-instance | One fixed canvas per page is the design |

### Decisions deferred (with reason)

| # | Question | Trigger to revisit | Authority | Fallback |
|---|---|---|---|---|
| X-1 | KTX2/Basis textures | Phone misses D5 at Checkpoint A, or a tier exceeds its GPU estimate at Step 0 | Aria proposes, Alan approves | stay on WebP |
| X-2 | Phones get live 3D or Fallback F | Stop condition 2 fires | Alan | live 3D on `low` |
| X-3 | Contact form backend | Page goes to a real client | Alan | link to contact page |

---

## Building without stopping to ask

**Decide alone, noted in the commit:**
- File structure, names, refactors inside `src/`
- Shader constants, easings, timings and colours inside the `DESIGN-MAP.md` ranges, tests green
- Placeholder copy, cities, stat numbers; debug overlay; scripts; README text
- Filling in numeric preset values in `DESIGN-MAP.md` during Steps 1–6 (they're tuning, recorded as they settle)

**Flag in `STATE/CURRENT.md` and keep going on the default:**
- Any visible look choice the plan didn't settle
- A new npm dependency beyond three, gsap, vite, @fontsource packages
- A cut made to hit D4–D7 (e.g. dropping clouds on `high`)
- Swapping one NASA texture source for another
- A red-team suggestion found unworkable mid-build (with the reason)

**Stop and ask:**
- Changing any decision in the table above
- Checkpoints A, B and C
- Any commit, branch or config change in aisandbox2; any push anywhere
- Pantheon, deploys, publishing
- A definition-of-done check still failing after one honest fix attempt
- Any asset or code that isn't ours, NASA public domain, or a listed open-source dependency

---

## Parallelism

Serial. Every step extends the same engine and scene, and the AI-paced savings from splitting are under an hour. Exception: Step 0's texture download runs in the background while the scaffold is written.

---

## Test Plan

- **Unit (`bun test`, before every commit):** `latLonToVector3`, region centring, terminator blend, seeded stars, arc geometry, contract v1 parsing and fallbacks, preset → keyframe builder, tier selection, counter formatter, texture manifest vs budgets.
- **Visual (Interceptor, every UI step):** screenshots at chapter start/middle/end; baselines kept in `tests/baselines/`; frame scrubs for motion. Offscreen-tab gotcha: rAF pauses, so drive `gsap.ticker.tick(); ScrollTrigger.update()` by hand when measuring.
- **Viewport matrix (Steps 1, 6, 7, 8):** 390×844, 390×667, 844×390, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080. Every step checks 390×844 and 1440×900; checkpoints run the full matrix.
- **Contrast (Steps 1, 7, 8):** `scripts/contrast-sample.ts` over the rendered screenshots (D7).
- **Performance (Steps 1, 7, 8):** Chrome trace (median, p95, long tasks, CLS); size report; Alan's phone for 60 s.
- **Resilience (Step 7, re-run at Step 8):** D11 event script; init/destroy loop.
- **Accessibility:** reduced-motion, WebGL-off and JS-off runs; keyboard pass; accessibility-tree check of stats and form; canvas `aria-hidden`.
- **Drupal (Step 8):** recipe twice; admin-only build; reorder/delete; Twig grep; logged-in run with the toolbar.

---

## Risks & Fallbacks

| Risk | Where | Fallback |
|---|---|---|
| Hero looks "stock" | Step 1 | Two iterations, then stop condition 1 → Fallback F |
| Phones too slow or run out of GPU memory | Step 1 (tested early) | `low` tier → X-1 KTX2 → Fallback F on phones |
| Text unreadable over bright Earth or sun | Steps 1–7 | Pixel-sampled D7; scrim tokens per tier; globe framing per breakpoint |
| iOS toolbar resizes cause jumps | Step 7 | `lvh` canvas; `visualViewport` debounce; re-seek |
| GSAP version clash in Drupal | Step 8 | Pinned 3.15.1 both sides; runtime assert |
| BigPipe/AJAX re-attach leaks | Step 8 | `once()` + `destroy()` on detach; init/destroy loop test |
| NASA download links move | Step 0 | Textures committed once fetched; `CREDITS.md` keeps source pages |
| Textures bloat aisandbox2's repo | Step 8 | Only WebP tiers committed (≤ ~6 MB); flag if over |

---

## Documentation update points

- Plan time: `CLAUDE.md`, `AGENTS.md`, `DESIGN-MAP.md` (done)
- Step 2: contract v1 in `README.md`
- Steps 1–6: numeric preset table in `DESIGN-MAP.md` as values settle
- Step 8: module `README.md`; pointer line in aisandbox2 `CLAUDE.md`
- Every session end: `STATE/CURRENT.md`

---

## Changelog

- v1 2026-11-11: created by PlanForge.
- v2 2026-11-11: Phase 3 review fixes (sizes and acceptance per step, D-row traceability, Checkpoint C before any aisandbox2 commit).
- v3.1 2026-11-11: no phone debugging over USB or LAN (Alan, security). D5 moves to an on-phone check after the push to dev; Checkpoint A was approved on desktop.
- v3 2026-11-11: red-team integrated (OpenAI gpt-5.5, `REVIEWS/REVIEW-001` and `-002`). Plan review: 8 critical, 8 important, 4 worth considering. Design review: 7 critical, 7 important, 3 worth considering. Adopted: versioned contract with city IDs (plan C1, design W2); Drupal behavior lifecycle and one-per-page rule (C2 → D-20); resilience step and D11 (C3, I4, I7); phone test moved into Step 1, phones start on `low` (C4, I5); measurable D2/D4/D5/D7 with p95, viewport matrix and pixel-sampled contrast (C5, design C3, C5, C7); GSAP pinned to 3.15.1 with a runtime assert, never attach annnimate's three (C6, W4); Fallback F defined with a trigger (C7); phased schedule, estimate raised to 16–24 h (C8); editor guardrails in D-14 (I1, design C4, I4); a11y for counters/forms/headings (I2, design I3, I4); LCP/CLS in D6 (I3); D10 wording (I6); seeded stars (I8); preset extension path (W1); tool check (W2); logged-in Drupal check (W3); low tier drops `backdrop-filter` (design C6); D-17 wording (design W1); reduced-motion list (design W3). Partly rebutted: D1 stays Alan's judgment (a named person's call is a valid check) but now ticks the written look targets; nav, footer and form stay outside the journey's paragraphs because Alan's rule is that navigation is a Drupal menu (design C4). Own finding while integrating: purple-light text fails 3.15:1 over a 0.72 scrim on a white pixel, so small text is never purple (DESIGN-MAP).
