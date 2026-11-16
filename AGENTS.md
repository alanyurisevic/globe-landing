# Globe Journey — Agent Guide

Read `STATE/CURRENT.md` before touching anything. Plan and decisions: `PLANS/globe-journey.md`. Tokens: `DESIGN-MAP.md`.

## 1. What this is

A scroll-driven 3D Earth landing page ("one day around the world") for a placeholder global outreach agency. Plain JS + three.js + GSAP ScrollTrigger, built with Vite and bun. The same engine later ships as the `globe_journey` Drupal module in aisandbox2.

## 2. Invariants

1. **The DOM is the only input.** The engine reads contract v1 `data-gj-*` attributes (plan D-4) and nothing else. Twig must be able to produce the same HTML. Bad input warns and falls back; it never throws.
2. **One canvas, one camera, one master timeline** (D-2, D-3). No per-section canvases or triggers.
3. **Presets, not free camera keyframes** (D-5). Unknown preset → `orbit` + warning.
4. **One engine source** in `src/`; Drupal gets a built copy via `scripts/sync-drupal.ts`, never hand edits (D-15).
5. **Only our code, NASA public-domain assets and the listed Wikimedia Commons stand-in photos** (CC BY / CC BY-SA, credited in the footer, Alan 2026-11-16). Every asset listed in `CREDITS.md`.
6. **All content is HTML; the canvas is `aria-hidden`.**
7. **GSAP 3.15.1 everywhere** (matches aisandbox2's annnimate). three.js is bundled ESM; never attach `annnimate/three`.
8. **One journey per page, scoped to its root**; every instance has a working `destroy()` (plan D-20, Step 7).

## 3. Build and test

```
bun install
bun run dev        # localhost:5173, add ?debug for the readout
bun run build      # dist/ + size report
bun test
bun scripts/fetch-textures.ts
```

Never npm/npx. Visual checks in real Chrome via Interceptor, never Playwright. In an offscreen tab rAF pauses: drive `gsap.ticker.tick(); ScrollTrigger.update()` by hand when measuring.

## 4. Layout

```
src/engine/   journey, presets, contract (DOM parsing), tiers, debug
src/scene/    earth, atmosphere, stars, sun, pins, arcs, moon
src/ui/       tokens.css, layout, counters
public/textures/  WebP tiers
scripts/      fetch-textures.ts, sync-drupal.ts
tests/        bun tests
```

## 7. Autonomy ranges

### 7.1 Decide alone (note it in the commit)
- File structure, names, refactors inside `src/`
- Shader constants, easings, timings, colours inside `DESIGN-MAP.md` ranges, tests green
- Placeholder copy, cities, stat numbers; debug overlay; scripts; README text

### 7.2 Flag in `STATE/CURRENT.md`, keep going on the default
- Visible look choices the plan didn't settle
- New npm dependency beyond three, gsap, vite, @fontsource
- Cuts made to meet performance budgets
- Swapping one NASA texture source for another

### 7.3 Stop and ask
- Changing a decision in the plan's Decisions table
- Checkpoints A (hero), B (full journey), C (Drupal)
- Any commit, branch or config change in aisandbox2; any push anywhere
- Pantheon, deploys, publishing
- A definition-of-done check still failing after one honest fix
- Any asset or code that isn't ours or NASA public domain

## 8. Common mistakes

| Mistake | Correct approach |
|---|---|
| Hard-coding copy in JS | Read it from the DOM |
| Turning on Bootstrap smooth scroll | Leave `$enable-smooth-scroll: false`; it breaks ScrollTrigger |
| Any violet or purple in the page design | The palette comes from the scene: `--gj-amber`, `--gj-sky`, `--gj-city-light` |
| Trusting a screenshot of an offscreen tab for motion | Tick GSAP by hand, then scrub |
| Waiting on `requestAnimationFrame` in a hidden Chrome window (the automation window is often covered): it never fires and the call times out like a frozen page | Check `document.hidden`; use `__gj.renderAt(t)` to render frames by hand |
| Fighting the interactive Chrome tab when it freezes (hidden window, tab group collapses, extension frames) | `bun scripts/shots.ts out 1600 900 "hero=0" "london=[data-gj-city-id=london]"` drives its own headless Chrome over CDP |
| Removing `data-1p-ignore` / `data-lpignore` / `data-bwignore` from the contact form | A password-manager extension injects its own frame into the form and the Chrome tools can't screenshot or script the page |

## 9. State documents

`STATE/CURRENT.md`, `STATE/DECISIONS.md`, `STATE/BLOCKED.md`, `PLANS/`, `REVIEWS/`.
