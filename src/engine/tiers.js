// Two performance tiers (plan D-9). Phones and small screens start on low
// and are never probed down from high.

export const TIERS = {
  high: { name: "high", dprCap: 1.75, textures: "high", clouds: true, stars: 4000, blur: true },
  low: { name: "low", dprCap: 1.25, textures: "low", clouds: false, stars: 1500, blur: false },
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
