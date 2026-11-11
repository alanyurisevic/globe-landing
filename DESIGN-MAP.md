# DESIGN-MAP — Globe Journey

**Source of truth:** no Figma (Alan, 2026-11-11). This file is authoritative until a Figma handoff exists; a later Figma lands as an explicit diff to this file, reviewed by Alan (plan D-17).

**One source for tokens:** every value below lives once as a CSS custom property in `src/ui/tokens.css`. The engine reads every shared colour (including the 3D-only ones) from computed styles at init, so CSS and WebGL can't drift.

## Page structure

| Region | Preset | Scene | HTML content | Drupal source |
|---|---|---|---|---|
| Nav | — | — | Logo, 3 anchor links, CTA button, mobile menu | Drupal menu + site branding block |
| 1 Hero | `dawn` | Earth lower-right, sun breaking over the upper-left edge, stars | Eyebrow, H1, sub, 2 CTAs | `gj_chapter` |
| 2 Where we work | `region` | Globe turns to the cities' centre; pins rise | Eyebrow, H2, intro, 5 city cards | `gj_chapter` + `gj_city` × 5 |
| 3 How it spreads | `arcs` | Arcs branch from the origin city in waves | Eyebrow, H2, body (a short list allowed in body) | `gj_chapter` (arc origin) |
| 4 Impact | `night` | Sun behind Earth; city lights glow | Eyebrow, H2, 3–4 stats | `gj_chapter` + `gj_stat` × 3–4 |
| 5 Contact | `moon` | Camera pulls back past the Moon | Eyebrow, H2, body, CTA; standalone also shows the form markup | `gj_chapter` (CTA links to the contact page) |
| Footer | — | — | Agency line, links, NASA credit line | Theme footer region; credit text from `globe_journey` |

Chapter start / middle / end: each chapter is `min-height: 160svh`. The scene reaches its preset at 35% through the chapter and holds until 65%; text is fully visible between 20% and 80%.

## Preset table (numeric targets, filled in as Steps 1–6 tune them)

| Preset | Camera distance (Earth radii) | Camera lat/lon | Globe rotation | Sun angle (from camera axis) | FOV | Earth on screen (≥ 992 px) |
|---|---|---|---|---|---|---|
| `dawn` | desktop 3.1 · phone 6.6 · landscape 3.6 | faces 22°N 12°E | spin to face | on the limb at 138° (upper-left), 1.05× limb angle | 35° · 45° phone | desktop: centre +20% x, +18% y; phone: centred, −20% y; landscape: +34% x, +12% y |
| `region` | TBD Step 3 | | faces cities' centre | ~40° | 35° | right half |
| `arcs` | TBD Step 4 | | | ~60° | 35° | right half, slightly further out |
| `night` | TBD Step 5 | | | ~170° | 35° | right half |
| `moon` | TBD Step 6 | | | ~80° | 35° | small, Moon in foreground |
| `orbit` | 3.2 | 15°N / 0° | slow spin | 60° | 35° | centred |

D2 checks against this table once each row is filled. A row left TBD fails D2.

## Breakpoints and viewport matrix

| Name | Width | Layout |
|---|---|---|
| Mobile | ≤ 991 px | Single column, globe centred behind text, `low` tier, stronger scrim |
| Desktop | ≥ 992 px | Text column left (max 520 px), globe framed right |

Test viewports: Galaxy Z Fold 7 folded and unfolded (exact CSS sizes measured on the device at Step 1), 390×844, 390×667 (short), 844×390 (landscape phone), 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080. Heights use `svh` for content and `lvh` for the canvas; content respects `env(safe-area-inset-*)`. Landscape phones and anything under 500 px tall: globe scaled down and pushed to the right edge, text column full width over a strong scrim.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--gj-space` | `#05060D` | Page background, canvas clear colour |
| `--gj-scrim-desktop` | `rgba(5,6,13,.72)` | Behind text blocks, `high` tier |
| `--gj-scrim-mobile` | `rgba(5,6,13,.82)` | Behind text blocks, `low` tier and ≤ 991 px |
| `--gj-text` | `#FFFFFF` | Headings and body |
| `--gj-text-muted` | `#C9CCD6` | Secondary text, labels |
| `--gj-purple` | `#7C3AED` | Primary button fill |
| `--gj-purple-light` | `#A78BFA` | Large text only (≥ 24 px), link underlines, icons |
| `--gj-yellow` | `#FACC15` | Eyebrows, secondary button fill, active pin, focus ring on dark |
| `--gj-ink` | `#0A0A12` | Text on yellow; focus ring on yellow buttons |
| `--gj-error` | `#FCA5A5` | Error text + icon (never colour alone) |
| `--gj-card-fill` | `rgba(255,255,255,.06)` | Card background |
| `--gj-card-border` | `rgba(255,255,255,.12)` | Card border |
| `--gj-atmosphere` | `#7DB7FF` | Atmosphere rim |
| `--gj-city-light` | `#FFD9A0` | Night-side city lights (warm white, never purple) |
| `--gj-sun` | `#FFF6D6` | Sun core; glow is tinted by `--gj-yellow` |
| `--gj-star` | `#E8ECFF` | Star colour |
| `--gj-arc-start` | `#7C3AED` | Arc base |
| `--gj-arc-end` | `#FACC15` | Arc tip |
| `--gj-pin` | `#A78BFA` | Inactive pin (active uses `--gj-yellow`) |

**Measured contrast (WCAG, 2026-11-11):**
- On `--gj-space`: white 20.2, muted 12.6, purple-light 7.4, yellow 13.2, error 10.7.
- White on purple button 5.7; ink on yellow button 12.9.
- **Worst case, desktop scrim over a pure white pixel** (`#4B4C51`): white 8.6, muted 5.3, purple-light **3.2** (fails for small text, which is why small text is never purple).
- Mobile scrim over pure white (`#323339`): white 12.6, muted 7.9, purple-light 4.6.

These are token checks only. D7 is decided by pixel sampling of rendered screenshots, and the scrim escalates (desktop → mobile value, then a solid panel) for any text block that fails.

Allowed tuning range (decide-alone tier): accents hue ±8°, lightness ±6%, as long as every text pair still passes D7.

## Type

| Role | Font | Size desktop / mobile | Weight | Line height | Max length (Drupal) |
|---|---|---|---|---|---|
| H1 | Space Grotesk | 72 / 40 px | 600 | 1.05 | 70 chars |
| H2 | Space Grotesk | 48 / 32 px | 600 | 1.1 | 80 chars |
| Eyebrow (yellow) | Inter | 13 / 12 px, uppercase, +0.12em | 600 | 1.2 | 40 chars |
| Body | Inter | 18 / 16 px | 400 | 1.6 | 600 chars per chapter |
| Card title | Space Grotesk | 22 / 20 px | 600 | 1.2 | 50 chars |
| Card text | Inter | 16 / 15 px | 400 | 1.5 | 160 chars |
| Stat number | Space Grotesk | 64 / 44 px, tabular | 500 | 1 | 8 chars incl. suffix |
| Button | Inter | 16 px | 600 | 1 | 28 chars |

No truncation anywhere: text wraps, cards and chapters grow. Max lengths are enforced in the Drupal forms. A real-length copy fixture (every field at its max) is part of the Step 6 and Step 8 screenshots.

Fonts: `@fontsource` Space Grotesk and Inter (SIL OFL), woff2, `font-display: swap`, the two hero weights preloaded.

## Spacing, radius, motion

- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px. Chapter padding 128 desktop / 96 mobile.
- Radius: cards 16 px, buttons 999 px (pill), inputs 12 px.
- Cards: `--gj-card-fill`, 1 px `--gj-card-border`; `backdrop-filter: blur(12px)` on `high` tier only; `low` tier uses the scrim colour solid at 0.88.
- Tap targets: buttons, nav links, menu items and inputs at least 44 px tall; 8 px minimum gap between targets.
- Motion: restrained (Alan's preference). Scrub `1`; chapter eases `power2.inOut`; pin rise `back.out(1.4)`, one small overshoot, no wobble; counters 1.2 s `power1.out`.
- **Reduced motion stops:** camera travel (scenes swap with a 200 ms opacity fade), star parallax, twinkle, pin pulse, arc draw-in (arcs shown complete), counters (final values shown), Moon pull-back (shown in place).

## Components and states

| Component | States |
|---|---|
| Nav | default, scrolled (scrim background), mobile menu open/closed (focus trapped while open, Esc closes), current-section link, focus |
| Primary button (purple fill, white text) | default, hover (lighten 6%), focus (2 px yellow outline, 3 px offset), active (darken 6%), disabled (40% opacity) |
| Secondary button (yellow fill, ink text) | same, but focus ring is 2 px white outside a 2 px ink inner ring so it shows on yellow |
| Text link | default (white, purple-light underline), hover (yellow underline), focus, visited = default |
| City card | default, active (1 px yellow border, its pin goes yellow) |
| Stat | final value in HTML; animated copy `aria-hidden` while counting |
| Form field | default, focus (purple-light outline), filled, error (`--gj-error` text + icon, message tied with `aria-describedby`), disabled |
| Form submit | default, submitting (spinner + "Sending…"), success message, error message. Standalone shows these states in a static demo only |
| Canvas | loading (stars and HTML first, Earth fades in over 600 ms), ready, texture failed (still image for that layer), context lost (still hero image until restored), no WebGL (still hero image), no JS (no canvas; `--gj-space` background) |

## 3D look targets (ticked at Checkpoint A)

1. Atmosphere: thin `--gj-atmosphere` rim (≈ 2.5% of radius), brighter on the sun side.
2. Terminator: soft, ≈ 8° wide; city lights only past it, tinted `--gj-city-light`.
3. Sun: `--gj-sun` core, wide soft glow tinted `--gj-yellow`; no hard lens-flare rings.
4. Ocean: a soft sun glint on water only (from the mask), none on land.
5. Stars: mostly faint, ~3% brighter; drift ≤ 1.5° with the cursor; no visible pattern repeats.
6. Arcs: `--gj-arc-start` → `--gj-arc-end`, 1.5–2 px on screen, apex height ∝ distance.

## Assets and budgets

| Asset | Source | `high` tier | `low` tier | Budget (each) |
|---|---|---|---|---|
| Earth day | NASA Blue Marble Next Generation | 4096×2048 WebP q80 | 2048×1024 q78 | 1.4 MB / 450 KB |
| Earth night | NASA Black Marble 2016 (grey) | 4096×2048 q75 | 2048×1024 q72 | 900 KB / 300 KB |
| Water mask | NASA Blue Marble land/water | 2048×1024 q70, grey | 1024×512 q70 | 150 KB / 50 KB |
| Clouds | NASA Blue Marble clouds | 2048×1024 q72, grey | — | 500 KB / — |
| Moon | NASA SVS CGI Moon Kit | 1024×512 q78 | same | 150 KB |
| Fallback hero | Rendered from the engine | 1920×1080 q80 | 1080×1920 q78 | 250 KB |
| Fonts | @fontsource Space Grotesk, Inter | woff2 subsets | same | 120 KB total |

Tier totals (textures only): `high` ≤ 3.5 MB, `low` ≤ 1.2 MB. Exact source URLs, file names and access dates are recorded in `CREDITS.md` by `scripts/fetch-textures.ts` at Step 0. Footer credit text: "Earth and Moon imagery: NASA Visible Earth, NASA Black Marble, NASA SVS." NASA imagery is used as imagery only; no NASA logo or implied endorsement.

## Gaps (decided, not guessed)

- No Figma: everything here is placeholder by Alan's call.
- Empty states: a region chapter with no cities falls back to `orbit`; an arcs chapter whose origin ID is missing skips arcs; a stats chapter with no stats hides the grid.
- Unknown preset: `orbit` plus a warning in `?debug`.
- Headings: the first chapter's heading renders as H1, every later chapter's as H2; heading is a required field.
