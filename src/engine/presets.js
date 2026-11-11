// Scene presets (plan D-5). Numbers mirror DESIGN-MAP.md's preset table.
// A preset turns into a flat SceneState for one layout; the timeline tweens
// between SceneStates, and the scene reads the state every frame.
//
// frame: where the Earth's centre sits on screen, as a fraction of the
// viewport (+x right, +y down) from the centre.
// sun: a camera-relative direction [x, y, z] (camera sits on +Z), or
// { limb: screenAngle, factor } to put it on the Earth's limb.

import { sunOnLimb, latLonToVector3 } from "./math.js";

const n = (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};

export const PRESETS = {
  dawn: {
    distance: { desktop: 3.1, mobile: 6.6, landscape: 3.6 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.2, 0.18], mobile: [0, -0.2], landscape: [0.34, 0.12] },
    face: { lat: 22, lon: 12 },
    sun: { limb: 138, factor: 1.05 },
    cityBoost: 1,
  },
  region: {
    distance: { desktop: 3.4, mobile: 6.2, landscape: 3.8 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.24, 0], mobile: [0, -0.22], landscape: [0.3, 0] },
    face: "cities", // centre of the chapter's cities
    sun: n(0.45, 0.35, 0.82),
    cityBoost: 0.6,
    pins: 1,
  },
  arcs: {
    distance: { desktop: 3.9, mobile: 7, landscape: 4.2 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.22, 0.02], mobile: [0, -0.22], landscape: [0.3, 0] },
    face: "arcs", // centre of the origin and its destinations, nudged north
    sun: n(0.75, 0.45, 0.48),
    cityBoost: 0.8,
    pins: 1,
    arcs: 1,
  },
  night: {
    distance: { desktop: 3.3, mobile: 6.4, landscape: 3.7 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.24, 0.04], mobile: [0, -0.22], landscape: [0.3, 0.04] },
    face: { lat: 24, lon: 45 },
    sun: { limb: 160, factor: 0.82 }, // just hidden behind the left limb: a rim of light, no visible sun
    cityBoost: 1.7,
    pins: 0.35,
    arcs: 1,
  },
  moon: {
    distance: { desktop: 13, mobile: 20, landscape: 14 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.26, -0.06], mobile: [0.12, -0.26], landscape: [0.3, -0.04] },
    face: { lat: 15, lon: 20 },
    sun: n(0.65, 0.35, 0.67),
    cityBoost: 0.8,
    moon: 1,
  },
  orbit: {
    distance: { desktop: 3.2, mobile: 6, landscape: 4 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.2, 0], mobile: [0, -0.2], landscape: [0.25, 0] },
    face: { lat: 15, lon: 0 },
    sun: n(0.6, 0.3, 0.75),
    cityBoost: 1,
  },
};

/** Which layout variant applies: desktop ≥ 992 px, else landscape or mobile. */
export function layoutFor(width, height) {
  if (width >= 992) return "desktop";
  return width > height ? "landscape" : "mobile";
}

export function resolvePreset(name, warn = () => {}) {
  if (PRESETS[name]) return PRESETS[name];
  warn(`unknown preset "${name}", using orbit`);
  return PRESETS.orbit;
}

/** Mean direction of a set of lat/lon points, back to lat/lon. */
export function centroid(points) {
  let x = 0, y = 0, z = 0;
  for (const p of points) {
    const v = latLonToVector3(p.lat, p.lon);
    x += v[0]; y += v[1]; z += v[2];
  }
  const l = Math.hypot(x, y, z) || 1;
  return { lat: (Math.asin(y / l) * 180) / Math.PI, lon: (Math.atan2(-z, x) * 180) / Math.PI };
}

/** Preset + chapter + layout → flat SceneState (all numbers, tweenable). */
export function sceneStateFor(preset, chapter, layout, allCities = []) {
  const p = PRESETS[preset] ?? PRESETS.orbit;
  let face = p.face;
  if (face === "cities") face = chapter.cities?.length ? centroid(chapter.cities) : PRESETS.orbit.face;
  if (face === "arcs") {
    const pts = chapter.origin ? [chapter.origin, ...allCities.filter((c) => c.id !== chapter.origin.id)] : [];
    face = pts.length ? centroid(pts) : PRESETS.orbit.face;
    face = { lat: face.lat + 8, lon: face.lon };
  }
  const distance = p.distance[layout];
  const sun = Array.isArray(p.sun) ? p.sun : sunOnLimb(distance, p.sun.limb, p.sun.factor);
  return {
    distance,
    fov: p.fov[layout],
    frameX: p.frame[layout][0],
    frameY: p.frame[layout][1],
    lat: face.lat,
    lon: face.lon,
    sunX: sun[0], sunY: sun[1], sunZ: sun[2],
    cityBoost: p.cityBoost,
    pins: p.pins ?? 0,
    arcs: p.arcs ?? 0,
    moon: p.moon ?? 0,
  };
}
