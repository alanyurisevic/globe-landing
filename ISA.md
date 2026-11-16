---
slug: globe-journey
phase: climbing
progress: 0/11
principal_stated_goal: "ok go ahead and plan it with planforge. for the redteaming, would it make sense for me to connect my openai account?"
---

# ISA — Globe Journey

## Goal

A scroll-driven 3D Earth landing page for a placeholder global outreach agency, first standalone, then a Drupal module in aisandbox2.

## Vision

Alan scrolls the hero on his phone and it feels like a premium product site, not a demo: sunrise over the Earth's edge, stars that move with him, and it stays smooth.

## Claims

The claims are the plan's definition of done, D1–D11, in `PLANS/globe-journey.md` (each names its check). They are not copied here so the two can't drift.

### Taste pass (Alan, 2026-11-16: "ok, let's implement all", the 8 changes from the taste-skill review)

Standalone page only; the Drupal module is out of scope for this pass.

- [x] T1 No violet in the page's design. Probe: `grep -ri "purple\|7C3AED\|A78BFA\|C4B5FD" src index.html` is empty. (grep, 2026-11-16)
- [x] T2 Every city card shows a photograph that renders, credited in the footer. Probe: real Chrome + shoot.mjs tiles at 2560/1440/390.
- [x] T3 The hero h1 names the service and a fact. Probe: copy-lint 0 FAIL 0 WARN.
- [x] T4 Each city card shows its true local time (the hero morning line was removed by Alan, 2026-11-16). Probe: `bun test` morning cases; faked clock in Chrome lists London, Lagos, Nairobi.
- [x] T5 Fonts are Newsreader + Hanken Grotesk and load. Probe: `document.fonts` loaded list.
- [x] T6 One filled button style; no eyebrows; city cards carry no link. Probe: index.html read.
- [x] T7 The impact chapter shows one figure, not a stat strip. Probe: copy-lint no copy-stat-strip.
- [x] T8 A real logo mark; scroll hint kept (Alan restored it 2026-11-16, amber wheel); flare ghosts and hexagons kept but recoloured amber/sky (Alan restored them 2026-11-16). Probe: hero screenshot.
- [x] T9 The Drupal module matches: time zone, photo (Media), crop and credit fields on `gj_city`; templates; engine synced; demo rebuilt. Probe: real Chrome on aisandbox2.ddev.site/globe-journey, 8 photos decode, h1 em, single stat, credit line. Committed (aisandbox2 e03c83ec) and on Pantheon dev: local DB imported via `terminus drush … sql-cli` (dev refuses direct MySQL; `import:database` needs a public URL), files rsynced add-only, dev DB backup `aisandbox2_dev_2026-11-16T20-30-04_UTC_database.sql.gz` taken first. Probe: real Chrome on dev-aisandbox2.pantheonsite.io/globe-journey, 8/8 photos, h1 em, single stat, scroll hint.
- [x] T10 Over 2000 px wide, text sits next to the globe (Alan, 2026-11-16: "too much empty space"). Gap at 2560: hero ~460 → ~60–100 px, arcs ~730 → ~250, impact ~760 → ~180; 1440 unchanged. Probe: real Chrome at 2560 (standalone + Drupal) computed rects; headless 1440 shot.
- [ ] T11 Arcs chapter gap at 2560 under ~150 px. Open: needs the globe moved in that scene (engine framing), not offered yet as done.
- [x] T12 On Drupal, the site header and the journey's own Meridian bar are both visible (Alan, 2026-11-16, chose "below Avoq, then sticks"). Bar = `.gj-nav--embedded` from new fields (`field_gj_brand`, `field_gj_nav_cta`, chapter `field_gj_nav_label`); nav CSS moved from page.css to journey.css. Probe: real Chrome on aisandbox2.ddev.site at 2560 (Avoq 64–136, bar 136–220; hides on scroll down, returns stuck at 64 on scroll up); headless 390 shot (logo + button readable). Local only, not committed or on dev.

### Learned

- The globe is framed as a share of the viewport while the copy was pinned to a fixed gutter, so any width past the design width opens a gap. Wide-screen layout lives in `--gj-wide` + the ≥ 1900 px type step (DESIGN-MAP, "Very wide").
- Same-specificity media rules later in `journey.css` override earlier ones: a wide-screen override has to sit after its base rule.

## Anti-claims

- No code, copy, layout or images from the reference page or any other site.
- No commit, push or config change in aisandbox2 without Alan's go-ahead.

## Decisions

See the plan's Decisions table (D-1 to D-20; D-12 revised 2026-11-16 for the taste pass).

- 2026-11-16: wide screens close the gap with layout (centred content area, bigger type), not by moving the globe, to keep the dawn framing approved at Checkpoint A.
