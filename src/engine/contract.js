// DOM contract v1 (plan D-4). readContract() pulls plain data out of the DOM;
// validateContract() is pure, so the rules are unit-tested without a browser.
// Bad input never throws: it produces a warning and a safe default.

export const CONTRACT_VERSION = "1";
export const KNOWN_PRESETS = ["dawn", "region", "arcs", "night", "moon", "orbit"];
export const KNOWN_SIDES = ["left", "right", "center"];

/** DOM → plain data. Keeps element references for the engine. */
export function readContract(root) {
  const data = {
    version: root.dataset.gjVersion,
    seed: root.dataset.gjSeed,
    moon: root.dataset.gjMoon,
    chapters: [],
  };
  for (const el of root.querySelectorAll("[data-gj-chapter]")) {
    data.chapters.push({
      el,
      id: el.dataset.gjId,
      preset: el.dataset.gjPreset,
      arcOrigin: el.dataset.gjArcOrigin,
      side: el.dataset.gjSide,
      cities: [...el.querySelectorAll("[data-gj-city]")].map((c) => ({
        el: c, id: c.dataset.gjCityId, lat: c.dataset.gjLat, lon: c.dataset.gjLon, name: c.dataset.gjCityName,
      })),
      stats: [...el.querySelectorAll("[data-gj-stat]")].map((s) => ({ el: s, value: s.dataset.gjValue, suffix: s.dataset.gjSuffix ?? "" })),
    });
  }
  return data;
}

const num = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));

/** Plain data → validated contract + warnings. Pure. */
export function validateContract(data) {
  const warnings = [];
  const warn = (m) => warnings.push(m);

  if (data.version !== CONTRACT_VERSION) warn(`contract version "${data.version ?? "missing"}" is not ${CONTRACT_VERSION}; reading it as v1`);
  const seed = Number.isFinite(num(data.seed)) ? Math.trunc(num(data.seed)) : (warn("seed missing or not a number, using 7"), 7);
  const moon = data.moon !== "false";

  const seenChapter = new Set();
  const seenCity = new Map();
  const chapters = [];
  data.chapters.forEach((c, i) => {
    let id = c.id;
    if (!id) { id = `chapter-${i + 1}`; warn(`chapter ${i + 1} has no data-gj-id, using "${id}"`); }
    if (seenChapter.has(id)) { const fixed = `${id}-${i + 1}`; warn(`duplicate chapter id "${id}", using "${fixed}"`); id = fixed; }
    seenChapter.add(id);

    let preset = c.preset;
    if (!KNOWN_PRESETS.includes(preset)) { warn(`chapter "${id}": unknown preset "${preset ?? "missing"}", using orbit`); preset = "orbit"; }

    const cities = [];
    for (const city of c.cities ?? []) {
      const lat = num(city.lat), lon = num(city.lon);
      if (!city.id) { warn(`chapter "${id}": a city has no data-gj-city-id, skipped`); continue; }
      if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) { warn(`city "${city.id}": lat/lon out of range, skipped`); continue; }
      if (seenCity.has(city.id)) { warn(`duplicate city id "${city.id}", second one skipped`); continue; }
      const parsed = { ...city, lat, lon, chapterId: id };
      seenCity.set(city.id, parsed);
      cities.push(parsed);
    }
    if (preset === "region" && cities.length === 0) { warn(`chapter "${id}": region preset with no valid cities, using orbit`); preset = "orbit"; }

    const stats = [];
    for (const s of c.stats ?? []) {
      const value = num(s.value);
      if (!Number.isFinite(value)) { warn(`chapter "${id}": stat value "${s.value}" is not a number, shown as written`); }
      stats.push({ ...s, value });
    }

    // Optional: which side of the screen the globe sits on (text goes opposite). Default right.
    let side = c.side ?? "right";
    if (!KNOWN_SIDES.includes(side)) { warn(`chapter "${id}": unknown side "${side}", using right`); side = "right"; }

    chapters.push({ ...c, id, preset, side, cities, stats });
  });

  // Arc origins resolve against every city on the page.
  for (const c of chapters) {
    if (c.preset !== "arcs") continue;
    if (!c.arcOrigin) { warn(`chapter "${c.id}": arcs preset without data-gj-arc-origin, arcs skipped`); c.origin = null; continue; }
    c.origin = seenCity.get(c.arcOrigin) ?? null;
    if (!c.origin) warn(`chapter "${c.id}": arc origin "${c.arcOrigin}" is not a city id on this page, arcs skipped`);
  }

  if (chapters.length === 0) warn("no chapters found");
  return { seed, moon, chapters, cities: [...seenCity.values()], warnings };
}
