# Current State — Globe Journey

*Last updated: 2026-11-11 by Aria*

## Where we are

Steps 0 and 1 built: scaffold, NASA textures (WebP tiers, all within budget), and the dawn hero (Earth day/night shader with city lights and ocean glint, atmosphere rim with forward scatter, procedural clouds on the high tier, seeded starfield with twinkle and 1.5° cursor parallax, sun on the limb, hero HTML). Waiting on **Checkpoint A**: Alan reviews the hero on desktop and on the Fold 7 / iPhone 17.

## Active plan

`PLANS/globe-journey.md`

## Recent decisions

- No Figma for now; DESIGN-MAP.md is the design source (2026-11-11)
- Placeholder brand "Meridian Outreach"; white text, purple + yellow accents (2026-11-11)
- Test phones: Galaxy Z Fold 7 (Chrome, primary; folded and unfolded, remote-inspected over USB from chrome://inspect) and an iPhone 17 (Safari) at Checkpoints A and B (2026-11-11)

## Flagged (went with the default; review in a batch)

- **Clouds are procedural, not NASA.** The NASA Blue Marble cloud image is no longer hosted (old eoimages host is down, the new host has no cloud file). Default: shader-generated clouds, high tier only, subtle. Alternative: drop clouds entirely. 2026-11-11
- **Water mask derived from the GEBCO bathymetry image** (land is pure white there), since the old land/water mask isn't hosted any more. Same visual result. 2026-11-11
- **Night texture is Black Marble 2016 grayscale**, tinted warm white in the shader (`--gj-city-light`). 2026-11-11
- **Added a third layout variant, `landscape`** (phones turned sideways): globe pushed to the right edge. The plan had only desktop/mobile. 2026-11-11
- **Phone hero framing:** wider lens (45°) and Earth in the upper half with the text below, so the sunrise stays visible on a portrait phone. 2026-11-11
- **Sun placement is computed from the camera distance** (`sunOnLimb`), so it always sits on the Earth's edge whatever the framing. 2026-11-11

## Measured so far

- Desktop (Alan's PC, Chrome, high tier, dpr 1): median frame 6–12 ms depending on what else the GPU was doing (monitor refresh caps it), p95 12–24 ms. Formal D4 trace is Step 7.
- Build: 140 KB gz JS (budget 300 KB, GSAP not added yet). Textures: high tier ≈ 0.80 MB, low ≈ 0.27 MB.
- Star parallax caps at exactly 1.500° (measured with the pointer at the corner).

## Known broken / incomplete

- No scroll story yet (Step 2). Below the hero is a placeholder section.
- Tier auto-drop only warns; switching lands in Step 7.
- No-WebGL still image not rendered yet (Step 7).

## Next session: pick up here

Get Alan's Checkpoint A verdict (desktop + phones). If approved, Step 2: scroll engine + DOM contract v1.
