import { describe, expect, test } from "bun:test";
import { validateContract } from "../src/engine/contract.js";
import { spansFromHeights, buildKeyframes, sampleKeyframes, chapterAt, nearestLon, HOLD_START, HOLD_END } from "../src/engine/keyframes.js";
import { sceneStateFor, centroid, PRESETS } from "../src/engine/presets.js";
import { pinScale, backOut, arcDraw, waveOf } from "../src/scene/staging.js";
import { arcPoints } from "../src/scene/arcs.js";
import { formatStat, decimalsOf } from "../src/ui/counters.js";

const city = (id, lat, lon) => ({ id, lat: String(lat), lon: String(lon) });
const base = () => ({
  version: "1", seed: "7", moon: "true",
  chapters: [
    { id: "dawn", preset: "dawn", cities: [], stats: [] },
    { id: "where", preset: "region", cities: [city("london", 51.5, -0.1), city("lagos", 6.5, 3.4)], stats: [] },
    { id: "spread", preset: "arcs", arcOrigin: "london", cities: [], stats: [] },
    { id: "impact", preset: "night", cities: [], stats: [{ value: "38", suffix: "" }] },
    { id: "contact", preset: "moon", cities: [], stats: [] },
  ],
});

describe("contract v1", () => {
  test("a valid page has no warnings", () => {
    const c = validateContract(base());
    expect(c.warnings).toEqual([]);
    expect(c.chapters.map((x) => x.preset)).toEqual(["dawn", "region", "arcs", "night", "moon"]);
    expect(c.chapters[2].origin.id).toBe("london");
    expect(c.cities.length).toBe(2);
  });
  test("unknown or missing preset falls back to orbit with a warning", () => {
    const d = base();
    d.chapters[0].preset = "sunrise";
    d.chapters[3].preset = undefined;
    const c = validateContract(d);
    expect(c.chapters[0].preset).toBe("orbit");
    expect(c.chapters[3].preset).toBe("orbit");
    expect(c.warnings.length).toBe(2);
  });
  test("bad cities are skipped; a region with none falls back to orbit", () => {
    const d = base();
    d.chapters[1].cities = [city("x", 120, 0), { id: "", lat: "1", lon: "1" }];
    const c = validateContract(d);
    expect(c.chapters[1].cities.length).toBe(0);
    expect(c.chapters[1].preset).toBe("orbit");
  });
  test("duplicate ids are fixed or skipped, never thrown", () => {
    const d = base();
    d.chapters[1].id = "dawn";
    d.chapters[1].cities.push(city("london", 1, 1));
    const c = validateContract(d);
    expect(new Set(c.chapters.map((x) => x.id)).size).toBe(5);
    expect(c.cities.filter((x) => x.id === "london").length).toBe(1);
  });
  test("an arc origin that isn't a city skips arcs with a warning", () => {
    const d = base();
    d.chapters[2].arcOrigin = "paris";
    const c = validateContract(d);
    expect(c.chapters[2].origin).toBeNull();
    expect(c.warnings.some((w) => w.includes("paris"))).toBe(true);
  });
  test("wrong version and bad seed warn but still read", () => {
    const d = base();
    d.version = "2";
    d.seed = "abc";
    const c = validateContract(d);
    expect(c.seed).toBe(7);
    expect(c.warnings.length).toBe(2);
  });
  test("moon can be switched off", () => {
    const d = base();
    d.moon = "false";
    expect(validateContract(d).moon).toBe(false);
  });
});

describe("keyframes", () => {
  test("spans cover 0..1 in proportion to height", () => {
    const s = spansFromHeights([100, 300, 100]);
    expect(s[0]).toEqual([0, 0.2]);
    expect(s[1][1]).toBeCloseTo(0.8, 9);
    expect(s[2][1]).toBe(1);
  });
  test("each chapter holds its state between 35% and 65% of its span; first starts at 0, last ends at 1", () => {
    const states = [0, 1, 2].map((i) => ({ distance: i, lat: 0, lon: 0 }));
    const spans = spansFromHeights([1, 1, 1]);
    const { frames, holds } = buildKeyframes(states, spans);
    expect(holds[0]).toEqual([0, spans[0][0] + (spans[0][1] - spans[0][0]) * HOLD_END]);
    expect(holds[1][0]).toBeCloseTo(1 / 3 + HOLD_START / 3, 9);
    expect(holds[2][1]).toBe(1);
    for (let i = 0; i < 3; i++) {
      const mid = (holds[i][0] + holds[i][1]) / 2;
      expect(sampleKeyframes(frames, mid).distance).toBeCloseTo(i, 9);
      expect(sampleKeyframes(frames, holds[i][0]).distance).toBeCloseTo(i, 9);
      expect(sampleKeyframes(frames, holds[i][1]).distance).toBeCloseTo(i, 9);
    }
  });
  test("sampling is the same scrolling down or up (pure function of progress)", () => {
    const states = [{ distance: 3 }, { distance: 9 }];
    const { frames } = buildKeyframes(states.map((s) => ({ ...s, lon: 0 })), spansFromHeights([1, 1]));
    const down = [0.1, 0.4, 0.7].map((t) => sampleKeyframes(frames, t).distance);
    const up = [0.7, 0.4, 0.1].map((t) => sampleKeyframes(frames, t).distance).reverse();
    expect(down).toEqual(up);
  });
  test("longitude takes the short way round", () => {
    expect(nearestLon(170, -170)).toBe(190);
    expect(nearestLon(-170, 170)).toBe(-190);
    expect(nearestLon(10, 40)).toBe(40);
  });
  test("chapterAt picks the span containing t", () => {
    const spans = spansFromHeights([1, 1, 2]);
    expect(chapterAt(spans, 0)).toBe(0);
    expect(chapterAt(spans, 0.3)).toBe(1);
    expect(chapterAt(spans, 0.99)).toBe(2);
    expect(chapterAt(spans, 1)).toBe(2);
  });
});

describe("presets → scene state", () => {
  test("region faces the centre of its cities", () => {
    const c = validateContract(base());
    const s = sceneStateFor("region", c.chapters[1], "desktop", c.cities);
    const ctr = centroid(c.chapters[1].cities);
    expect(s.lat).toBeCloseTo(ctr.lat, 9);
    expect(s.lon).toBeCloseTo(ctr.lon, 9);
    expect(s.pins).toBe(1);
  });
  test("centroid of two points on the equator is halfway", () => {
    const c = centroid([{ lat: 0, lon: 10 }, { lat: 0, lon: 50 }]);
    expect(c.lat).toBeCloseTo(0, 9);
    expect(c.lon).toBeCloseTo(30, 9);
  });
  test("every preset has every layout", () => {
    for (const [name, p] of Object.entries(PRESETS))
      for (const layout of ["desktop", "mobile", "landscape"]) {
        expect(p.distance[layout], `${name}.${layout}`).toBeGreaterThan(1);
        expect(p.frame[layout].length).toBe(2);
      }
  });
  test("night puts the sun behind the Earth; moon pulls the camera back", () => {
    const c = validateContract(base());
    const night = sceneStateFor("night", c.chapters[3], "desktop");
    expect(night.sunZ).toBeLessThan(-0.8);
    expect(night.cityBoost).toBeGreaterThan(1);
    const moon = sceneStateFor("moon", c.chapters[4], "desktop");
    expect(moon.distance).toBeGreaterThan(10);
    expect(moon.moon).toBe(1);
  });
});

describe("staging", () => {
  test("back.out overshoots once, lands on 1", () => {
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => backOut(i / 100)));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.15);
    expect(backOut(1)).toBeCloseTo(1, 9);
  });
  test("pins rise in order and are all up at progress 1", () => {
    expect(pinScale(0, 0, 5)).toBe(0);
    expect(pinScale(0.1, 0, 5)).toBeGreaterThan(pinScale(0.1, 4, 5));
    for (let i = 0; i < 5; i++) expect(pinScale(1, i, 5)).toBeCloseTo(1, 6);
  });
  test("arcs: waves start in order, all complete at 1", () => {
    expect(arcDraw(0.1, 0, 3)).toBeGreaterThan(0);
    expect(arcDraw(0.1, 2, 3)).toBe(0);
    for (let w = 0; w < 3; w++) expect(arcDraw(1, w, 3)).toBe(1);
    expect([0, 1, 2, 3, 4].map((i) => waveOf(i, 5, 3))).toEqual([0, 0, 1, 1, 2]);
  });
  test("arc geometry: ends on the surface, never dips below it, higher for longer arcs", () => {
    const london = { lat: 51.5, lon: -0.1 };
    const short = arcPoints(london, { lat: 6.5, lon: 3.4 });
    const long = arcPoints(london, { lat: 19.1, lon: 72.9 });
    for (const a of [short, long]) {
      expect(a.points[0].length()).toBeCloseTo(1.004, 6);
      expect(a.points.at(-1).length()).toBeCloseTo(1.004, 6);
      expect(Math.min(...a.points.map((p) => p.length()))).toBeGreaterThanOrEqual(1.0039);
    }
    expect(long.lift).toBeGreaterThan(short.lift);
  });
});

describe("counters", () => {
  test("format keeps the written decimals and suffix", () => {
    expect(formatStat(2.4, decimalsOf("2.4"), "M")).toBe("2.4M");
    expect(formatStat(38, decimalsOf("38"))).toBe("38");
    expect(formatStat(12000, 0, "+")).toBe("12,000+");
    expect(formatStat("n/a", 0, "")).toBe("n/a");
  });
});

import { insertStops, spansFromLayout, progressCentred } from "../src/engine/keyframes.js";
import { navState } from "../src/ui/page.js";

describe("tour stops", () => {
  const st = (lon, d = 3) => ({ distance: d, lat: 0, lon });
  test("stops replace the hold and are visited in order, short way round", () => {
    const spans = [[0, 0.3], [0.3, 0.7], [0.7, 1]];
    const { frames, holds } = buildKeyframes([st(10), st(0), st(40)], spans);
    const stops = [{ at: 0.4, state: st(-99) }, { at: 0.5, state: st(-74) }, { at: 0.6, state: st(170) }, { at: 0.65, state: st(-170) }];
    const out = insertStops(frames, spans[1], holds[1], stops);
    expect(out.map((f) => f.at)).toEqual([...out.map((f) => f.at)].sort((a, b) => a - b));
    expect(sampleKeyframes(out, 0.4).lon).toBeCloseTo(-99, 6);
    expect(sampleKeyframes(out, 0.5).lon).toBeCloseTo(-74, 6);
    // 170 → -170 is a 20° step, not 340°.
    const a = sampleKeyframes(out, 0.6).lon, b = sampleKeyframes(out, 0.65).lon;
    expect(Math.abs(b - a)).toBeCloseTo(20, 6);
  });
  test("stops outside the span are clamped into it", () => {
    const spans = [[0, 0.5], [0.5, 1]];
    const { frames, holds } = buildKeyframes([st(0), st(0)], spans);
    const out = insertStops(frames, spans[0], holds[0], [{ at: -0.2, state: st(5) }, { at: 0.9, state: st(6) }]);
    for (const f of out.filter((f) => f.state.lon === 5 || f.state.lon === 6)) { expect(f.at).toBeGreaterThan(0); expect(f.at).toBeLessThan(0.5); }
  });
});

describe("spans from layout", () => {
  test("a chapter owns the progress while the viewport centre is inside it", () => {
    // Three 1000px chapters, 800px viewport → travel 2200.
    const s = spansFromLayout([0, 1000, 2000], [1000, 1000, 1000], 800, 3000);
    expect(s[0][0]).toBe(0);
    expect(s[0][1]).toBeCloseTo((1000 - 400) / 2200, 9);
    expect(s[1][1]).toBeCloseTo((2000 - 400) / 2200, 9);
    expect(s[2][1]).toBe(1);
    expect(s[1][0]).toBe(s[0][1]);
  });
  test("progressCentred matches scroll math", () => {
    expect(progressCentred(400, 800, 3000)).toBe(0);
    expect(progressCentred(1500, 800, 3000)).toBeCloseTo(0.5, 9);
  });
});

describe("nav state", () => {
  test("shown near the top whatever the direction", () => expect(navState("hidden", 40, 10)).toBe("shown"));
  test("hides on scroll down, shows on scroll up, ignores jitter", () => {
    expect(navState("shown", 500, 400)).toBe("hidden");
    expect(navState("hidden", 480, 500)).toBe("shown");
    expect(navState("hidden", 503, 500)).toBe("hidden");
    expect(navState("shown", 497, 500)).toBe("shown");
  });
});

import { revealSide } from "../src/ui/reveal.js";

describe("globe sides and camera", () => {
  test("side is optional (default right) and bad values warn", () => {
    const d = base();
    d.chapters[1].side = "center";
    d.chapters[2].side = "middle";
    const c = validateContract(d);
    expect(c.chapters[0].side).toBe("right");
    expect(c.chapters[1].side).toBe("center");
    expect(c.chapters[2].side).toBe("right");
    expect(c.warnings.some((w) => w.includes("middle"))).toBe(true);
  });
  test("left mirrors the framing, sun and roll; center frames the globe in the middle, further back", () => {
    const c = validateContract(base());
    const ch = c.chapters[2];
    const right = sceneStateFor("arcs", { ...ch, side: "right" }, "desktop", c.cities);
    const left = sceneStateFor("arcs", { ...ch, side: "left" }, "desktop", c.cities);
    const center = sceneStateFor("arcs", { ...ch, side: "center" }, "desktop", c.cities);
    expect(left.frameX).toBeCloseTo(-right.frameX, 9);
    expect(left.sunX).toBeCloseTo(-right.sunX, 9);
    expect(left.camRoll).toBeCloseTo(-right.camRoll, 9);
    expect(center.frameX).toBe(0);
    expect(center.distance).toBeGreaterThan(right.distance);
  });
  test("phones ignore sides (globe stays centred up top)", () => {
    const c = validateContract(base());
    const s = sceneStateFor("arcs", { ...c.chapters[2], side: "left" }, "mobile", c.cities);
    expect(s.frameX).toBeGreaterThanOrEqual(0);
  });
  test("the camera swings further round as the story goes on", () => {
    const yaws = ["dawn", "region", "arcs", "night", "moon"].map((p) => PRESETS[p].camera.yaw);
    expect(yaws).toEqual([...yaws].sort((a, b) => a - b));
    expect(yaws.at(-1) - yaws[0]).toBeGreaterThanOrEqual(120);
  });
  test("camera pulls back mid-leg between chapters, not at the ends, not within a tour", () => {
    const frames = [
      { at: 0, state: { distance: 3, lon: 0 }, chapter: 0 },
      { at: 0.4, state: { distance: 3, lon: 0 }, chapter: 0 },
      { at: 0.6, state: { distance: 3, lon: 0 }, chapter: 1 },
      { at: 0.8, state: { distance: 3, lon: 0 }, chapter: 1 },
    ];
    expect(sampleKeyframes(frames, 0.5, undefined, 0.2).distance).toBeCloseTo(3.6, 9);
    expect(sampleKeyframes(frames, 0.4, undefined, 0.2).distance).toBeCloseTo(3, 9);
    expect(sampleKeyframes(frames, 0.7, undefined, 0.2).distance).toBeCloseTo(3, 9);
  });
});

describe("reveals", () => {
  test("cards alternate sides; text enters from the side it sits on", () => {
    expect([0, 1, 2, 3].map((index) => revealSide({ isCard: true, index }))).toEqual([-1, 1, -1, 1]);
    expect(revealSide({ isCard: false, chapterSide: "left", desktop: true })).toBe(1);
    expect(revealSide({ isCard: false, chapterSide: "right", desktop: true })).toBe(-1);
    expect(revealSide({ isCard: false, chapterSide: "left", desktop: false })).toBe(-1);
  });
});

import { hintVisible } from "../src/ui/scroll-hint.js";
describe("scroll hint", () => {
  test("shows at first, hides while scrolling, returns after 2 s idle, never near the end", () => {
    expect(hintVisible({ idleMs: Infinity, scrollY: 0, maxScroll: 5000 })).toBe(true);
    expect(hintVisible({ idleMs: 300, scrollY: 1200, maxScroll: 5000 })).toBe(false);
    expect(hintVisible({ idleMs: 2100, scrollY: 1200, maxScroll: 5000 })).toBe(true);
    expect(hintVisible({ idleMs: 9999, scrollY: 4800, maxScroll: 5000 })).toBe(false);
  });
});

import { scrollToRestore } from "../src/engine/lifecycle.js";
describe("scroll restore", () => {
  test("restores only on reload/back-forward, only if the browser left us at the top", () => {
    expect(scrollToRestore({ navType: "reload", currentY: 0, savedY: 6300 })).toBe(6300);
    expect(scrollToRestore({ navType: "back_forward", currentY: 0, savedY: 1200 })).toBe(1200);
    expect(scrollToRestore({ navType: "navigate", currentY: 0, savedY: 6300 })).toBeNull();
    expect(scrollToRestore({ navType: "reload", currentY: 6300, savedY: 6300 })).toBeNull();
    expect(scrollToRestore({ navType: "reload", currentY: 0, savedY: NaN })).toBeNull();
  });
});

import { progressState } from "../src/ui/progress.js";
describe("scroll progress rail", () => {
  const tops = [0, 900, 3000, 4000];
  test("fraction runs 0 → 1 and clamps", () => {
    expect(progressState({ scrollY: 0, maxScroll: 4000, viewport: 900, tops }).fraction).toBe(0);
    expect(progressState({ scrollY: 2000, maxScroll: 4000, viewport: 900, tops }).fraction).toBe(0.5);
    expect(progressState({ scrollY: 9999, maxScroll: 4000, viewport: 900, tops }).fraction).toBe(1);
    expect(progressState({ scrollY: 0, maxScroll: 0, viewport: 900, tops }).fraction).toBe(0);
  });
  test("active chapter is the one under the middle of the screen", () => {
    expect(progressState({ scrollY: 0, maxScroll: 4000, viewport: 900, tops }).active).toBe(0);
    expect(progressState({ scrollY: 500, maxScroll: 4000, viewport: 900, tops }).active).toBe(1);
    expect(progressState({ scrollY: 2600, maxScroll: 4000, viewport: 900, tops }).active).toBe(2);
    expect(progressState({ scrollY: 4000, maxScroll: 4000, viewport: 900, tops }).active).toBe(3);
  });
});

import { localTime, isMorning, mornings, morningLine } from "../src/ui/morning.js";
describe("morning readout", () => {
  const cities = [
    { name: "Mexico City", tz: "America/Mexico_City" },
    { name: "London", tz: "Europe/London" },
    { name: "Lagos", tz: "Africa/Lagos" },
    { name: "Nairobi", tz: "Africa/Nairobi" },
    { name: "Mumbai", tz: "Asia/Kolkata" },
  ];
  test("reads each city's local time from its time zone", () => {
    const d = new Date("2026-11-16T06:30:00Z");
    expect(localTime(d, "Europe/London").label).toBe("06:30");
    expect(localTime(d, "Africa/Nairobi").label).toBe("09:30");
    expect(localTime(d, "Asia/Kolkata").label).toBe("12:00");
    expect(localTime(new Date("2026-11-16T23:59:00Z"), "Europe/London").label).toBe("23:59");
  });
  test("morning is 05:00 up to 11:00", () => {
    expect([4, 5, 10, 11].map(isMorning)).toEqual([false, true, true, false]);
  });
  test("lists the cities where it is morning, earliest first", () => {
    const r = mornings(cities, new Date("2026-11-16T06:30:00Z"));
    expect(r.now.map((c) => c.name)).toEqual(["London", "Lagos", "Nairobi"]);
    expect(morningLine(r)).toBe("Morning now in");
  });
  test("with no morning anywhere, names where it comes next", () => {
    const r = mornings(cities, new Date("2026-11-16T21:00:00Z")); // Mumbai 02:30, Nairobi 00:00
    expect(r.now).toEqual([]);
    expect(r.next.name).toBe("Mumbai");
    expect(morningLine(r)).toBe("Morning reaches Mumbai in about 3 hours");
  });
});
