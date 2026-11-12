// City pins, parented to the globe so they turn with it. Each pin is three
// sprites: a solid core with a dark rim (normal blending, so it still reads
// over bright daytime land and cloud), a wide additive glow, and a ring that
// pulses outward. They rise one after another as `progress` goes 0 → 1.
import * as THREE from "three";
import { latLonToVector3 } from "../engine/math.js";
import { pinScale } from "./staging.js";

function canvasTexture(draw) {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  draw(c.getContext("2d"), s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// White disc with a dark outline; tinted by the material colour.
const coreTexture = () => canvasTexture((g, s) => {
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
  g.fillStyle = "rgba(10,10,18,0.85)"; g.fill();
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, 0, Math.PI * 2);
  g.fillStyle = "#fff"; g.fill();
});

const glowTexture = () => canvasTexture((g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.75)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.22)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
});

const ringTexture = () => canvasTexture((g, s) => {
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
  g.strokeStyle = "#fff"; g.lineWidth = s * 0.06; g.stroke();
});

export function createPins({ cities, colors }) {
  const group = new THREE.Group();
  group.name = "pins";
  const maps = { core: coreTexture(), glow: glowTexture(), ring: ringTexture() };
  const idleCore = new THREE.Color("#F5F3FF");
  const idleGlow = new THREE.Color("#C4B5FD");
  const active = new THREE.Color(colors.yellow);

  const sprite = (map, blending) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending }));
    s.renderOrder = 5; // after the cloud shell
    s.scale.setScalar(0);
    return s;
  };

  const pins = cities.map((city) => {
    const pos = latLonToVector3(city.lat, city.lon, 1.014);
    const parts = {
      glow: sprite(maps.glow, THREE.AdditiveBlending),
      ring: sprite(maps.ring, THREE.AdditiveBlending),
      core: sprite(maps.core, THREE.NormalBlending),
    };
    for (const p of Object.values(parts)) { p.position.set(...pos); group.add(p); }
    return { city, ...parts };
  });

  return {
    group,
    pins,
    /** progress 0..1 raises the pins in order; activeId glows yellow; time drives the pulse. */
    update(progress, activeId, time, still) {
      pins.forEach(({ city, glow, ring, core }, i) => {
        const s = pinScale(progress, i, pins.length);
        const isActive = city.id === activeId;
        const k = isActive ? 1.35 : 1;
        const breathe = still ? 1 : 1 + 0.1 * Math.sin(time * 2.4 + i);
        const o = Math.min(1, s * 1.2);

        core.scale.setScalar(s * 0.042 * k);
        core.material.color.copy(isActive ? active : idleCore);
        core.material.opacity = o;

        glow.scale.setScalar(s * 0.17 * k * breathe);
        glow.material.color.copy(isActive ? active : idleGlow);
        glow.material.opacity = o;

        // Ring: grows from the core and fades, about once every 1.6 s.
        const phase = still ? 0.35 : ((time / 1.6 + i * 0.37) % 1);
        ring.scale.setScalar(s * (0.05 + 0.14 * phase) * k);
        ring.material.color.copy(isActive ? active : idleGlow);
        ring.material.opacity = o * (1 - phase) * (isActive ? 1 : 0.7);
      });
    },
    dispose() {
      for (const m of Object.values(maps)) m.dispose();
      for (const p of pins) for (const k of ["glow", "ring", "core"]) p[k].material.dispose();
    },
  };
}
