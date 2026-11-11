// Scene presets (plan D-5). Numbers mirror DESIGN-MAP.md's preset table.
// frame: where the Earth's centre sits on screen, as a fraction of the
// viewport (+x right, +y down) from the centre.
// sun: either a fixed direction [x, y, z], or { limb: screenAngle, factor }
// to place it on the Earth's limb whatever the camera distance.

const n = (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};

export const PRESETS = {
  dawn: {
    distance: { desktop: 3.1, mobile: 6.6, landscape: 3.6 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0.2, 0.18], mobile: [0, -0.2], landscape: [0.34, 0.12] },
    face: { lat: 22, lon: 12 }, // Europe/Africa turned toward us, still at night
    sun: { limb: 138, factor: 1.05 }, // breaking over the upper-left edge
    cityBoost: 1,
  },
  orbit: {
    distance: { desktop: 3.2, mobile: 6, landscape: 4 },
    fov: { desktop: 35, mobile: 45, landscape: 35 },
    frame: { desktop: [0, 0], mobile: [0, 0], landscape: [0.25, 0] },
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
