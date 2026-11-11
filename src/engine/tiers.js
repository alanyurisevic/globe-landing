// Two performance tiers (plan D-9). Phones and small screens start on low
// and are never probed down from high.
//
// maxPixels caps the drawing buffer as well as the DPR, so a 2560-wide window
// at 1.5× (7M pixels) renders at about 3.2M instead.

export const TIERS = {
  high: { name: "high", dprCap: 1.75, maxPixels: 3_200_000, textures: "high", clouds: true, stars: 20000, blur: true },
  low: { name: "low", dprCap: 1.25, maxPixels: 1_600_000, textures: "low", clouds: false, stars: 8000, blur: false },
};

export function pickTier({ width, cores, override } = {}) {
  if (override && TIERS[override]) return TIERS[override];
  if (width >= 992 && (cores ?? 8) >= 6) return TIERS.high;
  return TIERS.low;
}

/** After the 2 s probe: drop high → low when the median fps is under 45. */
export function shouldDrop(tier, medianFrameMs) {
  return tier.name === "high" && medianFrameMs > 1000 / 45;
}

/** Render DPR: the device DPR, capped by the tier and by its pixel budget. */
export function renderDpr(tier, width, height, deviceDpr = 1) {
  const byBudget = Math.sqrt(tier.maxPixels / Math.max(1, width * height));
  return Math.max(0.5, Math.min(deviceDpr || 1, tier.dprCap, byBudget));
}
