# Current State — Globe Journey

*Last updated: 2026-11-16 by Aria*

## Where we are

Steps 0–8 built. The Drupal module `globe_journey` is installed in aisandbox2 locally with a demo page at https://aisandbox2.ddev.site/globe-journey, built entirely from paragraphs. All Step 7 checks pass on both the standalone page and the Drupal page. **Checkpoint C:** nothing is committed or pushed in aisandbox2 yet; waiting on Alan to approve the commit, the push to Pantheon dev, and the DB + files push.

## Active plan

`PLANS/globe-journey.md` (v3.1)

## Recent decisions

- No Figma for now; DESIGN-MAP.md is the design source (2026-11-11)
- Placeholder brand "Meridian Outreach"; white text, dawn amber + atmosphere blue accents (2026-11-16; was purple + yellow)
- Checkpoint A approved on desktop; phones checked only once the site is on dev (2026-11-11)

## Flagged (went with the default; review in a batch)

- **Security headers added in `vercel.json`** (content security policy, no framing, nosniff, referrer and permissions policies). Loading anything from another site needs a CSP change there. The dev pages moved from `public/dev/` to `dev/`: same addresses under `bun run dev`, no longer in the build. 2026-12-28
- **Clouds are procedural**, baked once into a texture at startup (NASA's cloud image is no longer hosted). High tier only. Alternative: no clouds. 2026-11-11
- **Water mask derived from the GEBCO bathymetry image** (the old land/water mask isn't hosted any more). 2026-11-11
- **Added a `landscape` layout variant** for phones turned sideways. 2026-11-11
- **Phone hero framing:** 45° lens, Earth in the top half, text below. 2026-11-11
- **Sun placement is computed from camera distance** (`sunOnLimb`), and its glow fades when the sun is behind the Earth (night chapter: rim of light, no visible sun). 2026-11-11
- **Pixel budget per tier** (high 3.2M, low 1.6M drawing-buffer pixels) on top of the DPR cap, with a 0.5 DPR floor. 2026-11-11
- **Contact form marked "ignore" for password managers** (`data-1p-ignore`, `data-lpignore`, `data-bwignore`, `data-form-type="other"`). It has no logins, and an injected extension frame blocked the Chrome test tools. Autofill of name/email still works. 2026-11-11
- **Phones: city cards are spaced ~half a screen apart** so the globe and pins show between them. 2026-11-11
- **Region chapter and contact chapter flow normally** (not pinned), because five cards / a form don't fit one screen. 2026-11-11
- **Arcs stay drawn into the night chapter** (they read well over the city lights); pins dim to 35%. 2026-11-11

- **Where we work is now a city tour** (Alan: more globe rotation, North American cities): Mexico City → Toronto → New York → London → Lagos → Nairobi → Dubai → Mumbai, the globe facing each city while its card is centred, tilted to 75% of the city latitude. 2026-11-11
- **Nav hides on scroll down and returns on scroll up** (Alan); always shown within 80 px of the top and whenever it has keyboard focus. 2026-11-11
- **Fixed chapter spans** to use scroll progress (viewport centre inside the chapter); they were measured against page height, which drifted scenes against the text. 2026-11-11

- **The globe changes sides per chapter** (Alan): right → centre (city tour, cards alternate left/right around it) → left → right → left, set per chapter with `data-gj-side`. Phones keep it centred up top. 2026-11-11
- **Livelier camera** (Alan): each chapter has its own orbit angle and roll (yaw swings 0° → 160° across the page, so the stars sweep), and the camera pulls back 18% midway between chapters. Globe, sun and Moon turn with the camera so each shot keeps its framing. 2026-11-11
- **Text and cards slide in from their own side** as they enter, and back out on scroll up. 2026-11-11
- **Stars: 20,000 on desktop / 8,000 on phones** (was 4,000 / 1,500), brighter, with a faint Milky Way band. 2026-11-11
- **Ocean glint toned down** and clouds made fainter (the glint read as a white blob). 2026-11-11

- **Scroll hint** at the bottom (Alan): shows on load, hides while scrolling, returns after 2 s idle, never at the end. 2026-11-11
- **Contrast is checked with reduced motion on**, so the region chapter is sampled at its first stop only; the other tour stops use the same cards and scrims. 2026-11-11

- **Drupal structure is built by idempotent drush scripts** (`scripts/globe_journey/structure.php`, `demo.php`) in the annnimate style, with config exported, instead of a recipe (plan D-14 said recipe). Same result, matches how aisandbox2 already works. 2026-11-11
- **In Drupal the theme's top bar and menu replace our nav** (D-14); our hide-on-scroll nav only exists on the standalone page. The site's external-link module adds a mail icon to "Email us". 2026-11-11
- **Scroll position is restored from sessionStorage** on reload/back-forward when the browser leaves the page at the top. Defensive; tested in unit tests. 2026-11-11

## Measured so far

- Step 8, Drupal page in headless Chrome (2026-11-11): 8/8 resilience checks pass; full scroll median 7.6 ms, p95 8.3 ms. Reordering chapters in the data reorders the journey (verified by swapping arcs and night, then restoring). Templates contain no literal copy.

- Step 7, headless Chrome on Alan's PC (2026-11-11): full scroll at 1440×900 high tier, median 6.1 ms, p95 6.2 ms, 0 long tasks over 1,968 frames. 10 engine restarts: heap change −0.6 MB. Contrast: worst text block 1.27× its WCAG requirement (desktop), 1.34× (390×844).

- Desktop (Alan's PC, Chrome, high tier): 6–12 ms median frames while the window was visible, earlier in the session. Formal D4 trace is Step 7.
- Build: 194 KB gz JS including GSAP (budget 300 KB). Textures: high ≈ 0.80 MB, low ≈ 0.27 MB.
- Tests: 51 pass (contract, keyframes, presets, staging, arcs, counters, tiers, textures, math).

## Known broken / incomplete

- Alan's interactive Chrome tab still freezes for the automation tools (not for visitors: headless Chrome runs the same page at 6.1 ms frames with no errors). Visual checks now use `scripts/shots.ts`.

- Tier auto-drop only warns; switching lands in Step 7. Same for no-WebGL still image, context-loss rebuild, contrast sampling script, viewport matrix beyond 390×844 / 844×390 / desktop.
- Preset numbers for region/arcs/night/moon are in `src/engine/presets.js` but not yet copied into the DESIGN-MAP preset table (D2 needs them).
- The browser automation window was hidden for part of the session, so the later screenshots used `__gj.renderAt()` instead of live scrolling; a live scroll-through on a visible window is still owed.

## Next session: pick up here

Get Alan's Checkpoint B verdict on desktop. Then Step 7 (resilience, performance, fallbacks).

## Taste-skill pass (Alan: "implement all", 2026-11-16)

Standalone page only. **The Drupal module and its templates were not touched**; they still carry the old copy, eyebrows, four stats and no city photos, and they need a `gj_city` image field + time zone before they can match. The shared CSS keeps `.gj-eyebrow`, `.gj-btn--secondary` and the four-stat grid so the Drupal page doesn't break when the engine is next synced.

- **Palette:** purple removed everywhere (buttons, arcs, pins, progress rail, logo, flare streak). Dawn amber `#F5B14C` + atmosphere blue `#9CC8FF`, taken from the scene.
- **Type:** Newsreader + Hanken Grotesk (dealt by the taste skill for a service page), replacing Space Grotesk + Inter.
- **Copy:** hero h1 now names the service and a fact ("Public campaigns run by locals, in 64 languages."); eyebrows dropped; one filled button style; most chapter CTAs removed; city-card "Plan something similar" links removed; contact h2 and button rewritten; footer no longer says "placeholder agency" (the meta description still does).
- **Photos:** one Wikimedia Commons stand-in per city card, credited in the footer and CREDITS.md. Toronto, New York and Nairobi first picks were rejected (readable shop sign, 1970s archive frame with children, large brand logo). Nairobi is cropped low to keep a phone-number sign and a product box out of frame.
- **Morning readout:** `src/ui/morning.js` + `data-gj-tz` on each city; each card shows its city's live local time. The hero line ("Morning now in … / Morning reaches …") was removed at Alan's request the same day (felt random); the code still supports it if a `.gj-now` element is present. Note: from about 17:00 to 23:30 UTC no city is in its morning, so the hero shows the "Morning reaches …" form during North American afternoons. Not tied to the 3D terminator (the dawn framing was approved at Checkpoint A; moving the sun with the clock would change it).
- **Impact:** one figure (2.4M) set large with its sentence; the 38/64/2.4M/24h strip is gone.
- **Clichés:** lens-flare ghost discs and hexagons removed, then restored in amber and sky at Alan's request the same day; scroll-hint mouse removed, then put back on both pages at Alan's request the same day (amber wheel); new logo mark, a dark globe with dawn on its edge.
