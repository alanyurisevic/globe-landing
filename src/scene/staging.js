// Pure staging curves for pins and arcs (unit-tested).

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** GSAP back.out(1.4): one small overshoot, then settle. */
export function backOut(x, s = 1.4) {
  const t = x - 1;
  return 1 + (s + 1) * t * t * t + s * t * t;
}

/** Pin i of n rises over its own slice of 0..1, slices overlapping a little. */
export function pinScale(progress, i, n) {
  if (n <= 0) return 0;
  const slice = 1 / (n * 0.7 + 0.3);
  const start = i * slice * 0.7;
  const local = clamp01((progress - start) / slice);
  return local <= 0 ? 0 : backOut(local);
}

/**
 * Arcs draw in waves: arcs are sorted by distance and grouped into `waves`;
 * wave w draws over its own slice of 0..1. Returns draw progress for arc i.
 */
export function arcDraw(progress, waveIndex, waves) {
  const slice = 1 / waves;
  return clamp01((progress - waveIndex * slice * 0.8) / (slice * 1.2));
}

/** Split arc indices (already sorted by distance) into `waves` groups. */
export function waveOf(i, n, waves) {
  return Math.min(waves - 1, Math.floor((i / Math.max(1, n)) * waves));
}
