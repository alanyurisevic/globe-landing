<!-- Reviewer: OpenAI gpt-5.5-2026-04-23 (reasoning high), 2026-11-11. Design red-team. Tokens in/out: 8043/3429 -->

# Globe Journey Design Red-Team Findings

## Critical

**C1. DESIGN-MAP does not cover the full page the plan builds.**  
The “Page structure → chapters” table covers five chapters, but Step 6 and D-14 also build a footer, NASA credits, contact form markup, and the “Components and states” table includes a Nav with logo, 3 anchors, CTA, and mobile menu. None of those have layout, copy rules, spacing, breakpoint behavior, or CMS fields in DESIGN-MAP. This is not a complete design contract. Add explicit sections for **Global nav**, **Contact form**, **Footer/credits**, **loading/fallback states**, and **chapter start/mid/end states**.

**C2. Single source of truth is asserted but already violated.**  
DESIGN-MAP says “Tokens live once, as CSS custom properties,” yet the colour table defines `--gj-scrim` as “desktop / mobile” two values in one token, and D-9/D-11 introduce performance/layout tiers not represented as tokens. WebGL reads “colour tokens,” but arcs, atmosphere, stars, sun glow, city lights, scrim opacity, and tier settings are partly prose constants in “3D look targets” and D-8/D-9. Change this to concrete tokens, e.g. `--gj-scrim-desktop`, `--gj-scrim-mobile`, `--gj-atmosphere-rim`, `--gj-city-light`, `--gj-arc-start`, `--gj-arc-end`, and require WebGL to read all shared colours from computed CSS.

**C3. Contrast acceptance can be gamed and is not measuring the actual design.**  
DESIGN-MAP’s contrast numbers test text against `--gj-space` and a made-up “worst-case scrim colour `#1A1B2E`.” But the actual design places translucent `rgba(5,6,13,.72/.82)` and `backdrop-filter` over a bright moving Earth, sun, arcs, and city lights. D7 then allows “contrast script over token pairs + screenshot spot-check,” which will miss real failures. Replace D7/design contrast rule with pixel-sampled contrast over screenshots for every chapter midpoint and breakpoint, with the WebGL canvas visible behind the scrim. Define minimum scrim opacity escalation when sampled contrast fails.

**C4. Drupal paragraph model D-14 cannot produce the designed page.**  
D-14 defines `globe_journey → gj_chapter → optional gj_city/gj_stat`, but DESIGN-MAP requires nav labels/CTA, contact form markup, footer/NASA credits, 5 case cards, 3 short steps, 3–4 stats, and CTA buttons. There are no fields for nav anchors, footer text, form labels/help/error text, “How it spreads” steps, arc origin/destinations, NASA credit display text, or per-chapter CTA variants. Step 4’s `data-gj-arcs` is also not represented in D-14. Add paragraph/field definitions for these or remove the claim in D9 that “every visible word comes from a field.”

**C5. Breakpoints are underspecified for the viewport realities most likely to break this.**  
DESIGN-MAP only defines Mobile ≤991 and Desktop ≥992, with check widths 390/768/1024/1440/1920. It ignores landscape phones, 430–480 phones, 820–912 tablets, 1366 laptops, short viewports, and iOS Safari dynamic toolbars. “Each chapter is at least 150vh” plus D-2 fixed canvas is especially risky on iOS. Add viewport-height test points: 390×844, 844×390, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080, and a short 390×667 case. Define behavior using `svh/dvh`, safe-area insets, and minimum readable content height.

**C6. Platform limits are acknowledged nowhere in the design contract.**  
Cards use `backdrop-filter: blur(12px)` over a fixed WebGL canvas (“Spacing, radius, motion”), exactly the combo that causes expensive compositing. D-2 fixes the canvas behind all chapters, which is fragile with iOS Safari toolbars and address-bar resizing. DESIGN-MAP needs a performance-safe visual fallback: no `backdrop-filter` on low tier / iOS, use opaque or pre-blended scrim, and specify canvas resize behavior on `visualViewport` changes.

**C7. Acceptance criteria invite subjective sign-off rather than enforceable design fidelity.**  
D1 is “developer approves,” D5 is one developer phone, D7 is token-pair contrast, D10 is a credits file, and D2’s “within 2% of preset” is meaningless unless preset values are defined. A bad implementation can pass. Add a preset table with numeric camera/sun/rotation targets to DESIGN-MAP, define screenshot baselines for all chapter midpoints, require 95th percentile frame time not just median in D4, and require contrast sampling against rendered pixels.

## Important

**I1. Component states are incomplete for the promised page.**  
The “Components and states” table omits loading, empty, long-content, no-JS, no-WebGL, reduced-motion, texture-loading, validation success, form submitting, mobile nav transition, and link visited/current states. The “Gaps” section mentions empty/long copy only vaguely. Add these states per component, especially form fields, buttons, nav, cards, stats, and canvas fallback.

**I2. Error styling uses yellow, which conflicts with the design language and may fail meaning.**  
Form errors are “yellow text + icon” in the components table, but yellow is also sun glow, active pin, arc tip, and secondary button fill. This makes error state visually ambiguous. If the palette is fixed, define an error treatment with icon + text + `aria-describedby`, not colour alone, and verify contrast over rendered scrims.

**I3. Tap target and focus requirements are not specified.**  
The user asked for 44px tap targets. DESIGN-MAP lists button font size and line height but no min-height/min-width for buttons, nav links, card controls, form inputs, or mobile menu items. Add `min-height: 44px`, touch spacing, and focus ring behavior for dark and yellow backgrounds. Current yellow focus outline on a yellow secondary button can disappear.

**I4. Heading order is asserted only in the Test Plan, not designed.**  
Accessibility says “sensible heading order,” but DESIGN-MAP’s chapter table uses H1 then H2s without defining what happens if editors omit headings, reorder chapters, or add a sixth chapter. D-14 allows arbitrary paragraph reordering. Add CMS validation: exactly one H1, subsequent chapters render H2, empty heading fields produce no broken hierarchy or are required.

**I5. Asset provenance is too vague to be license/audit safe.**  
DESIGN-MAP asset rows say “NASA Blue Marble Next Generation,” “NASA Black Marble 2016,” “NASA Blue Marble clouds,” and “NASA SVS CGI Moon Kit” but give no URLs, month, projection, file names, or license page. D-6 says “topo+bathy, one month” but not which month. Add exact source URLs, source filenames, date accessed, projection assumptions, derivative conversion settings, and the exact footer credit text.

**I6. Texture budget is probably fictional until compression settings are specified.**  
D6 requires textures ≤3.5 MB desktop and ≤1.2 MB mobile, while D-7 uses 4096×2048 day and night plus 2048 clouds/mask. DESIGN-MAP does not specify WebP quality, alpha handling, mipmap policy, or whether byte budget includes fallback hero and Moon. Add per-file budgets and conversion parameters; otherwise the size report can be made to pass by over-compressing visible quality.

**I7. “Long copy” rule is not implementable.**  
DESIGN-MAP says “headings wrap, max 3 lines desktop; body max 520 px; cards grow.” It does not say what happens after 3 lines, with real Drupal editor copy, long city names, huge stats, long CTA labels, form errors, or translated-like text. Add truncation/no-truncation rules, max character guidance, overflow behavior, and screenshot tests with real-length copy fixtures.

## Worth considering

**W1. `D-17` undermines this document as contract.**  
DESIGN-MAP says a future Figma “replaces this file’s values.” Since there is no Figma, this creates permission to invalidate implementation choices later. Change to: “Until a signed Figma handoff exists, DESIGN-MAP is authoritative; later Figma changes require an explicit migration diff.”

**W2. City/card matching “by order” is brittle.**  
Step 3 says cards match pins by order. Drupal editors will reorder cards/cities. Add stable IDs or make each `gj_city` own its card fields and pin data in one paragraph.

**W3. Reduced motion still sounds visually busy.**  
D-10 says scenes cross-fade on chapter enter, but DESIGN-MAP’s motion still includes counters, pin pulse, twinkle, and active glows. Define exactly which animations stop under `prefers-reduced-motion`.

## Strengths the design got right

- The five-chapter narrative is clear and maps to presets (`dawn`, `region`, `arcs`, `night`, `moon`) in DESIGN-MAP and D-5.  
- The plan correctly avoids editor-controlled free camera motion; presets reduce CMS breakage.  
- The intent to share CSS tokens with WebGL is right, even though the token list is incomplete.  
- The fallback concepts in D-10 and empty-state notes in DESIGN-MAP are the right direction.  
- Reusing `annnimate/gsap` / `scrolltrigger` and copying the `scroll_sequence` module pattern is appropriate for the verified Drupal site.

## Specific design-map edits recommended

1. Add sections: `Global nav`, `Contact form`, `Footer/credits`, `Loading`, `No WebGL`, `Reduced motion`, `Texture loading`, and `No JS`.  
2. Replace `--gj-scrim` with explicit desktop/mobile/low-tier tokens and add WebGL colour tokens for atmosphere, city lights, stars, arcs, sun, pins.  
3. Add a numeric preset table for `dawn`, `region`, `arcs`, `night`, `moon`, `orbit`: camera position, globe rotation, sun angle, FOV, target composition.  
4. Add rendered-pixel contrast acceptance, not token-only contrast.  
5. Expand breakpoint matrix to include width × height, landscape phones, tablets, 1366 laptops, short viewports, `svh/dvh`, safe areas.  
6. Amend D-14 fields to include nav, footer, form labels/errors, steps, arcs, CTA variants, credits, and stable city IDs.  
7. Add low-tier/iOS rule: disable `backdrop-filter`, use solid/scrim fallback, and define fixed-canvas resize behavior.  
8. Add exact NASA source URLs, filenames, licenses, conversion settings, and per-file byte budgets.