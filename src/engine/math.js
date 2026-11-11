// Pure math shared by the scene and the tests. No three.js imports here.

const DEG = Math.PI / 180;

/**
 * Unit vector for a latitude/longitude, matching three.js SphereGeometry UVs
 * with an equirectangular texture (u = 0 at 180°W, u = 0.5 at 0°).
 */
export function latLonToVector3(lat, lon, radius = 1) {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  return [
    radius * Math.cos(phi) * Math.cos(lambda),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(lambda),
  ];
}

/**
 * Globe Euler rotation (order XYZ: spin about Y, then tilt about X) that turns
 * the point at lat/lon to face +Z, i.e. the camera.
 */
export function rotationToFace(lat, lon) {
  return { x: lat * DEG, y: -Math.PI / 2 - lon * DEG };
}

/** Day amount across the terminator. Mirrors the GLSL in earth.js. */
export const TERMINATOR_WIDTH = 0.07; // sin(4°): the blend spans about 8°
export function terminatorBlend(nDotL) {
  const e0 = -TERMINATOR_WIDTH;
  const e1 = TERMINATOR_WIDTH;
  const t = Math.min(1, Math.max(0, (nDotL - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** City-light strength: full on the dark side, zero on the day side. */
export function cityLightAmount(nDotL) {
  return 1 - terminatorBlend(nDotL + 0.04);
}

/**
 * Sun direction (from the Earth's centre) that puts the sun on the Earth's
 * limb as seen by a camera on +Z at `distance`: `screenAngle` is where around
 * the limb (0° = right, 90° = up), `limbFactor` > 1 pushes it just outside.
 * The sun sits `sunDistance` from the centre, so we solve for the parallax.
 */
export function sunOnLimb(distance, screenAngle, limbFactor = 1.04, sunDistance = 60) {
  const target = Math.asin(1 / distance) * limbFactor; // angle seen from the camera
  let off = target;
  for (let i = 0; i < 20; i++) off += target - sunSeenAngle([Math.sin(off), 0, -Math.cos(off)], distance, sunDistance);
  const a = screenAngle * DEG;
  return [Math.sin(off) * Math.cos(a), Math.sin(off) * Math.sin(a), -Math.cos(off)];
}

/** Angle off the camera's view axis at which the sun appears (camera on +Z looking at the origin). */
export function sunSeenAngle(dir, distance, sunDistance = 60) {
  const [x, y, z] = dir.map((c) => c * sunDistance);
  return Math.atan2(Math.hypot(x, y), distance - z);
}

/**
 * Sun halo strength from where the sun appears relative to the Earth's limb
 * (ratio = seen angle / limb angle): hidden well behind the disc → 0, on or
 * outside the limb → 1. Sun in front of the camera (ratio irrelevant) is
 * handled by depth: the halo sits behind the camera and isn't drawn.
 */
export function haloVisibility(ratio) {
  const t = Math.min(1, Math.max(0, (ratio - 0.8) / 0.2));
  return t * t * (3 - 2 * t);
}

/** Small seeded PRNG (mulberry32), so star fields repeat for screenshots. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Median and 95th percentile of a list of numbers. */
export function frameStats(samples) {
  if (!samples.length) return { median: 0, p95: 0 };
  const s = [...samples].sort((a, b) => a - b);
  const at = (q) => s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))];
  return { median: at(0.5), p95: at(0.95) };
}
