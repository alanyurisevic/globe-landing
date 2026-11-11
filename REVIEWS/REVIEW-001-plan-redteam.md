<!-- Reviewer: OpenAI gpt-5.5-2026-04-23 (reasoning high), 2026-11-11. Plan red-team. Tokens in/out: 7122/4077 -->

# Globe Journey Plan Red-Team Findings

## Critical (must address before implementation)

**C1. The DOM contract is too thin and will break Drupal/v0.2 expansion.**  
Decision **D-4** says the engine reads only `data-gj-*` attributes, but it does not define a schema, version, required root settings, instance identity, validation severity, ordering rules, or how complex values are encoded. Step 3 matches cards to pins “by order,” and Step 4 uses `data-gj-arcs = origin + destinations`, which is hand-wavy and fragile in Drupal paragraph output. This will fail when editors reorder nested cities, omit fields, or create two similar city names. Change **D-4 / Step 2** to add a versioned contract: `data-gj-root data-gj-version="1" data-gj-instance="..."`, explicit chapter IDs, city IDs, arc origin/destination IDs, parseable JSON only where necessary, validation errors surfaced in `?debug`, and Drupal field constraints matching the contract.

**C2. Multiple instances, BigPipe, and AJAX re-attach are not designed.**  
The plan assumes “one fixed canvas” in **D-2** and “one master timeline” in **D-3**, but Step 8 drops this into Drupal without specifying Drupal behaviors, `once()`, detach cleanup, BigPipe/AJAX refresh, or multiple `[data-gj-root]` elements. A single global `window.gsap`, global ScrollTrigger, fixed canvas, and unscoped selectors will collide if a page, modal, preview, or AJAX response contains another journey. Change **Step 8** to require a Drupal behavior with per-root instances, `once('globe-journey')`, scoped queries, explicit destroy on detach, `ScrollTrigger.kill()` per instance, library attachment only when the component renders, and tests for two roots on one page plus AJAX attach/detach.

**C3. Major browser failure modes are omitted.**  
**Step 7 / D-10** cover only initial no-WebGL and reduced motion. There is no handling for texture load failure, partial texture corruption, WebGL context loss/restoration, resize/orientation change, bfcache restore, scroll restoration into the middle of the page, or tab visibility changes. These are not edge cases on iOS Safari and Drupal pages. Add a required “runtime resilience” sub-step before Step 8: `webglcontextlost/restored`, TextureLoader `onError` fallback to still/material, `ResizeObserver` + `orientationchange` debounce + `ScrollTrigger.refresh()`, `pageshow` with `event.persisted`, `visibilitychange`, and deterministic teardown/re-init.

**C4. Mobile/iOS performance risk is deferred until too late.**  
The plan admits the riskiest part is phones, but **Step 7** comes after all features are built. **D-7** WebP textures are compressed on network but expand to large GPU memory; 4096/2048 textures plus night, clouds, mask, moon, stars, shaders, and post-like glow can blow iOS memory. **D5** uses “the developer’s phone” and a debug FPS counter, which is too gameable and unspecified. Move a mobile performance spike into **Step 1**: real iOS Safari device, thermal-after-60s test, 95th percentile frame time, memory/context-loss observation, DPR cap validation, and a hard rule that mobile starts from low tier, not high→probe→drop.

**C5. Acceptance criteria are subjective or easy to game.**  
**D1** is “developer approves,” not measurable. **D4** uses median frame time only, hiding stutters; **D5** uses an in-page debug counter; **D2** checks only chapter midpoints; **D7** checks token pairs plus spot checks rather than actual rendered contrast over the globe. **D6** says JS ≤250 KB gzipped, likely unrealistic with three + GSAP unless tree-shaking is verified. Tighten these: specify device/browser matrix, cold/warm cache, 95th percentile and long tasks, actual screenshot contrast sampling, exact bundle accounting excluding/including vendored Drupal libraries, and automated failure thresholds.

**C6. The shared standalone/Drupal engine contract is under-specified.**  
**D-15** says standalone bundles GSAP while Drupal reads `window.gsap`; the risk table waves away version mismatch by saying APIs are stable across 3.12–3.15. But the verified site has **GSAP 3.15.1** in `annnimate`; standalone says “current npm release” in **D-1**. That invites subtle ScrollTrigger differences. Pin standalone GSAP to **3.15.1**, assert `gsap.version` and `ScrollTrigger.version` at runtime in Drupal, fail loudly in `?debug`, and document exact `*.libraries.yml` dependencies on `annnimate/gsap` and `annnimate/scrolltrigger`. Also state that three.js is bundled ESM and never uses the deprecated r160 UMD global.

**C7. The fallback to `scroll_sequence` is not actually prepared.**  
Stop trigger #1/#2 says fall back to the existing frame sequence module, but no step creates frames, frame counts, export camera paths, WebP encoding settings, or DOM compatibility with `scroll_sequence`. This is a fake safety net. Add a pre-render pipeline spike or remove this fallback. At minimum define: frame dimensions per tier, number of frames, output path, recipe integration, and how Drupal switches between live canvas and sequence.

**C8. Schedule is fantasy.**  
The estimate “8–12 hours” covers a custom Earth shader, texture acquisition/conversion, responsive WebGL scene, GSAP scroll engine, accessibility fallbacks, mobile performance, Drupal SDC, paragraph recipes, idempotent recipe tests, library build, docs, and visual testing. Step 1 alone says “< 1 day” for premium hero shader work. Revise to phased delivery: v0.1 standalone hero, v0.2 full journey, v0.3 performance/fallbacks, v0.4 Drupal. Do not combine Drupal acceptance with visual polish under the same 1-day Step 8.

## Important (address during build)

**I1. Drupal editor UX is shallow.**  
**D-14 / D9** say editors build from paragraphs, but there are no field constraints, help text, preset descriptions, lat/lon validation, required chapter minimums, preview behavior, or guardrails against deleting required dawn/moon chapters. Add config constraints, form help, defaults, allowed ranges, and admin preview/fallback image fields.

**I2. Accessibility is more than contrast and `aria-hidden`.**  
The Test Plan mentions heading order and focus styles, but **Step 6** has “contact form markup” without label requirements, error states, or keyboard behavior. Counters in **Step 5** can be noisy if animated text is exposed. Pins/arcs convey information by color and motion only. Add requirements: semantic static text equivalent for stats/cities/arcs, labelled form controls, no `aria-live` counter spam, visible skip/CTA focus state over canvas, and reduced-motion meaning “no animated cross-fade” unless user-safe.

**I3. SEO/LCP is not defined.**  
**D6** says hero text visible before textures, but there is no LCP target, fallback image preload strategy, font loading strategy, noscript content, metadata, or guarantee that the fixed canvas does not become the LCP bottleneck. Add acceptance: HTML headline is server-rendered, fallback hero image dimensions/preload are defined, fonts use `font-display`, no layout shift from canvas init, and no content hidden behind JS.

**I4. Memory lifecycle is missing.**  
No step requires disposal of geometries, materials, textures, render targets, event listeners, GSAP timelines, or ScrollTriggers. This matters for Drupal AJAX detach and bfcache. Add engine `destroy()` acceptance and a test that initializes/destroys repeatedly without growing renderer info counts.

**I5. Deferred decisions trigger too late.**  
**X-1** revisits KTX2 only after **D5/D6 fails after Step 7**, when all texture tooling is already built around WebP. Decide earlier: Step 0 should test WebP decode/GPU memory on target mobile; if over budget, switch to KTX2 before shader/material work hardens.

**I6. Texture licensing wording is internally contradictory.**  
**D10** says “no third-party code,” but the project uses three.js, GSAP, Vite, `@fontsource`, and maybe ffmpeg. Rewrite D10 to “no unapproved third-party creative assets or copied site code; OSS dependencies documented with licenses.” Also verify NASA use/credit/endorsement language in `CREDITS.md`.

**I7. Scroll restoration will cause wrong initial state.**  
A user can reload or return from bfcache mid-page. **D-3 / Step 2** assume the timeline starts cleanly. Add initialization that waits for layout, calls `ScrollTrigger.refresh()`, seeks to current scroll, and handles `history.scrollRestoration` deliberately.

**I8. Random starfield hurts regression and polish.**  
**D-8** uses random procedural stars. Without a seed, screenshots and visual comparisons drift. Add a deterministic seed stored in root settings or presets.

## Worth considering (defer or document)

**W1. Preset model may block v0.2/v0.3.**  
**D-5** hard-codes six presets. If later versions need per-chapter duration, easing, pin behavior, or alternate regions, the current DOM has nowhere to put it. Document a preset registry extension path now.

**W2. ffmpeg/tooling assumptions are unstated.**  
**Step 0** relies on ffmpeg under bun/WSL/ddev, but installation and reproducibility are not specified. Add a check script or document required binaries.

**W3. Z-index and Bootstrap interactions are untested.**  
A fixed full-viewport canvas behind Bootstrap content can clash with navbars, modals, offcanvas, admin toolbar, and contextual links. Add a Drupal visual check with toolbar and authenticated editor UI.

**W4. The deprecated three.js r160 in `annnimate` can still leak globally.**  
The plan says “we won’t use” it, but if both libraries load on a page, globals/CSS/debug assumptions may confuse maintainers. Document that `globe_journey` does not depend on `annnimate/three` and must not attach it.

## Strengths the plan got right

- **D-2 / D-3** choosing one canvas and one master timeline is a sane baseline for a scroll-scrubbed journey.  
- **D-4** DOM-first input is the right instinct for Drupal portability.  
- **D-10 / D8** at least acknowledge reduced motion and no-WebGL fallbacks.  
- **Step 8** correctly intends to copy the existing `scroll_sequence` module pattern instead of inventing Drupal structure from scratch.  
- The plan correctly notes the verified site’s Bootstrap smooth-scroll issue and avoids re-enabling it.

## Plan elements to add or sharpen

1. Add a “Step -1 technical spike”: iOS Safari performance, WebGL context loss, texture memory, GSAP 3.15.1 compatibility.  
2. Replace **D-4** with a versioned schema and Drupal field validation mapping.  
3. Add Drupal behavior lifecycle requirements: multiple roots, BigPipe/AJAX attach/detach, destroy/re-init tests.  
4. Pin dependency versions, especially GSAP, and assert them at runtime.  
5. Replace subjective/gameable acceptance checks with device-specific, 95th-percentile, cold-cache, actual-render criteria.  
6. Split the schedule into standalone proof, full journey, resilience/performance, then Drupal integration.