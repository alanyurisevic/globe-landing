// Chapters → keyframes on a 0..1 journey. Pure, so it's unit-tested.
//
// Each chapter owns a span of the journey proportional to its height. The
// scene reaches the chapter's state 35% of the way through its span and holds
// it until 65%; between holds it travels to the next chapter's state. The
// first chapter is already in place at 0, the last holds to 1.

export const HOLD_START = 0.35;
export const HOLD_END = 0.65;

/** Heights → [start, end] spans that cover 0..1. */
export function spansFromHeights(heights) {
  const total = heights.reduce((s, h) => s + Math.max(0, h), 0) || 1;
  let acc = 0;
  return heights.map((h) => {
    const start = acc / total;
    acc += Math.max(0, h);
    return [start, acc / total];
  });
}

/**
 * Chapter spans in scroll progress (0..1 over rootHeight − viewport): a
 * chapter owns the progress range while the viewport centre is inside it.
 * tops are relative to the root's top. First span starts at 0, last ends at 1.
 */
export function spansFromLayout(tops, heights, viewport, rootHeight) {
  const travel = Math.max(1, rootHeight - viewport);
  const p = (y) => Math.min(1, Math.max(0, (y - viewport / 2) / travel));
  const spans = tops.map((top, i) => [p(top), p(top + heights[i])]);
  if (spans.length) { spans[0][0] = 0; spans[spans.length - 1][1] = 1; }
  for (let i = 1; i < spans.length; i++) spans[i][0] = spans[i - 1][1];
  return spans;
}

/** Scroll progress at which an element's centre sits at the viewport centre. */
export function progressCentred(centreY, viewport, rootHeight) {
  return Math.min(1, Math.max(0, (centreY - viewport / 2) / Math.max(1, rootHeight - viewport)));
}

/** Wrap a longitude so it's the shortest way round from `from`. */
export function nearestLon(from, to) {
  let d = ((to - from + 540) % 360) - 180;
  return from + d;
}

/**
 * states[i] is the SceneState for chapter i. Returns keyframes
 * [{ at, state }] in order, plus each chapter's hold window.
 */
export function buildKeyframes(states, spans) {
  const frames = [];
  const holds = [];
  let prevLon = states[0]?.lon ?? 0;
  states.forEach((s, i) => {
    const [a, b] = spans[i];
    const len = b - a;
    const holdIn = i === 0 ? 0 : a + len * HOLD_START;
    const holdOut = i === states.length - 1 ? 1 : a + len * HOLD_END;
    const state = { ...s, lon: nearestLon(prevLon, s.lon) };
    prevLon = state.lon;
    frames.push({ at: holdIn, state, chapter: i });
    if (holdOut > holdIn) frames.push({ at: holdOut, state, chapter: i });
    holds.push([holdIn, holdOut]);
  });
  return { frames, holds };
}

/**
 * Sample the keyframes at journey progress t with an ease on each travel leg.
 * swell: on legs between two different chapters, the camera pulls back by up
 * to this fraction of its distance at mid-leg (0 at both ends), so chapter
 * changes feel like a move rather than a slide.
 */
export function sampleKeyframes(frames, t, ease = (x) => x, swell = 0) {
  if (!frames.length) return null;
  if (t <= frames[0].at) return { ...frames[0].state };
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (t <= b.at) {
      const raw = b.at === a.at ? 1 : (t - a.at) / (b.at - a.at);
      const k = ease(raw);
      const out = {};
      for (const key of Object.keys(b.state)) out[key] = a.state[key] + (b.state[key] - a.state[key]) * k;
      if (swell && a.chapter !== b.chapter && "distance" in out) out.distance *= 1 + swell * Math.sin(Math.PI * raw);
      return out;
    }
  }
  return { ...frames[frames.length - 1].state };
}

/**
 * Replace one chapter's hold with a series of stops (a tour). `stops` are
 * { at, state } inside the chapter's span; the hold frames between holdIn and
 * holdOut are removed, the stops are clamped into the span and inserted, and
 * longitudes are re-unwrapped so every leg takes the short way round.
 */
export function insertStops(frames, span, hold, stops, chapter) {
  const [a, b] = span;
  const eps = 1e-6;
  const kept = frames.filter((f) => f.at < hold[0] - eps || f.at > hold[1] + eps);
  const clamped = stops
    .map((s) => ({ at: Math.min(b - eps, Math.max(a + eps, s.at)), state: { ...s.state }, chapter }))
    .sort((x, y) => x.at - y.at);
  const all = [...kept, ...clamped].sort((x, y) => x.at - y.at);
  for (let i = 1; i < all.length; i++) all[i] = { ...all[i], state: { ...all[i].state, lon: nearestLon(all[i - 1].state.lon, all[i].state.lon) } };
  return all;
}

/** Which chapter index is "active" at progress t (the one whose span contains t). */
export function chapterAt(spans, t) {
  for (let i = 0; i < spans.length; i++) if (t < spans[i][1]) return i;
  return spans.length - 1;
}

/** power2.inOut, matching GSAP's curve. */
export const power2InOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
