// ?debug overlay: tier, frame stats, scene numbers, contract warnings.
import { frameStats } from "./math.js";

export function createDebug(enabled) {
  const samples = [];
  const warnings = [];
  let el = null;
  let last = performance.now();
  let contextLost = 0;
  let info = {};
  if (enabled) {
    el = document.createElement("pre");
    el.className = "gj-debug";
    el.setAttribute("aria-hidden", "true");
    document.body.append(el);
  }
  let frame = 0;
  return {
    warn(msg) { warnings.push(msg); console.warn(`[globe-journey] ${msg}`); },
    contextLost() { contextLost++; },
    set(obj) { Object.assign(info, obj); },
    tick(now) {
      const dt = now - last;
      last = now;
      if (dt > 0 && dt < 500) { samples.push(dt); if (samples.length > 240) samples.shift(); }
      if (!el || ++frame % 15) return;
      const { median, p95 } = frameStats(samples);
      el.textContent = [
        `tier ${info.tier}  dpr ${info.dpr}`,
        `frame median ${median.toFixed(1)} ms (${(1000 / (median || 1)).toFixed(0)} fps)  p95 ${p95.toFixed(1)} ms`,
        `context lost ${contextLost}`,
        ...Object.entries(info).filter(([k]) => !["tier", "dpr"].includes(k)).map(([k, v]) => `${k} ${v}`),
        ...warnings.map((w) => `⚠ ${w}`),
      ].join("\n");
    },
    stats: () => ({ ...frameStats(samples), count: samples.length, contextLost, warnings: [...warnings], ...info }),
    dispose: () => el?.remove(),
    resetSamples: () => { samples.length = 0; },
  };
}
