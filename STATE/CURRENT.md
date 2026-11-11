# Current State — Globe Journey

*Last updated: 2026-11-11 by Aria*

## Where we are

Steps 0–7 done. The standalone journey is complete and hardened: no-WebGL / failed-texture / context-loss fallbacks (still images rendered from the engine), tier downgrade on a slow probe, phone-toolbar resize handling, reload mid-page, reduced motion. Checked by `scripts/check-resilience.ts` (8/8 pass) and `scripts/contrast-sample.ts` (150 text blocks, all pass). Next: Step 8, the Drupal module in aisandbox2.

## Active plan

`PLANS/globe-journey.md` (v3.1)

## Recent decisions

- No Figma for now; DESIGN-MAP.md is the design source (2026-11-11)
- Placeholder brand "Meridian Outreach"; white text, purple + yellow accents (2026-11-11)
- Checkpoint A approved on desktop; phones checked only once the site is on dev (2026-11-11)

## Flagged (went with the default; review in a batch)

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

## Measured so far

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
