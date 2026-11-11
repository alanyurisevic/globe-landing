// City pins: a small glowing dot with a soft halo, parented to the globe so
// they turn with it. They rise one after another as `progress` goes 0 → 1.
import * as THREE from "three";
import { latLonToVector3 } from "../engine/math.js";
import { pinScale } from "./staging.js";

function glowTexture() {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.32, "rgba(255,255,255,0.25)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createPins({ cities, colors }) {
  const group = new THREE.Group();
  group.name = "pins";
  const map = glowTexture();
  const idle = new THREE.Color(colors.pin);
  const active = new THREE.Color(colors.yellow);
  const pins = cities.map((city) => {
    const material = new THREE.SpriteMaterial({ map, color: idle.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(...latLonToVector3(city.lat, city.lon, 1.012));
    sprite.scale.setScalar(0);
    group.add(sprite);
    return { city, sprite };
  });

  return {
    group,
    pins,
    /** progress 0..1 raises the pins in order; activeId glows yellow; time drives the pulse. */
    update(progress, activeId, time, still) {
      pins.forEach(({ city, sprite }, i) => {
        const s = pinScale(progress, i, pins.length);
        const isActive = city.id === activeId;
        const pulse = still ? 1 : 1 + 0.12 * Math.sin(time * 2.4 + i);
        sprite.scale.setScalar(s * (isActive ? 0.085 : 0.06) * pulse);
        sprite.material.color.copy(isActive ? active : idle);
        sprite.material.opacity = Math.min(1, s * 1.2);
      });
    },
    dispose() {
      map.dispose();
      for (const { sprite } of pins) sprite.material.dispose();
    },
  };
}
