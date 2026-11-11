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
    frames.push({ at: holdIn, state });
    if (holdOut > holdIn) frames.push({ at: holdOut, state });
    holds.push([holdIn, holdOut]);
  });
  return { frames, holds };
}

/** Sample the keyframes at journey progress t with an ease on each travel leg. */
export function sampleKeyframes(frames, t, ease = (x) => x) {
  if (!frames.length) return null;
  if (t <= frames[0].at) return { ...frames[0].state };
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (t <= b.at) {
      const k = b.at === a.at ? 1 : ease((t - a.at) / (b.at - a.at));
      const out = {};
      for (const key of Object.keys(b.state)) out[key] = a.state[key] + (b.state[key] - a.state[key]) * k;
      return out;
    }
  }
  return { ...frames[frames.length - 1].state };
}

/** Which chapter index is "active" at progress t (the one whose span contains t). */
export function chapterAt(spans, t) {
  for (let i = 0; i < spans.length; i++) if (t < spans[i][1]) return i;
  return spans.length - 1;
}

/** power2.inOut, matching GSAP's curve. */
export const power2InOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
