// Sun: a directional light plus two additive sprites. The core is hidden by
// the Earth (depth tested); the halo is not, so it blooms over the limb.
import * as THREE from "three";

function radialTexture(stops, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSun({ colors, distance = 60 }) {
  const group = new THREE.Group();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture([[0, "rgba(255,255,255,1)"], [0.18, colors.sun], [0.4, "rgba(255,236,170,0.35)"], [1, "rgba(255,220,120,0)"]]),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  core.scale.setScalar(9);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture([[0, "rgba(255,246,214,0.6)"], [0.12, "rgba(255,228,150,0.22)"], [0.4, "rgba(250,204,21,0.05)"], [1, "rgba(250,204,21,0)"]]),
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true,
  }));
  halo.scale.setScalar(30);
  halo.renderOrder = 10;
  group.add(core, halo);
  const light = new THREE.DirectionalLight(0xffffff, 2);
  const dir = new THREE.Vector3(1, 0, 0);
  return {
    group, light, core, halo,
    setDirection(v) {
      dir.copy(v).normalize();
      group.position.copy(dir).multiplyScalar(distance);
      light.position.copy(dir).multiplyScalar(10);
    },
    // haloFactor fades the un-occluded halo when the sun is well behind the Earth.
    setOpacity(o, haloFactor = 1) { core.material.opacity = o; halo.material.opacity = o * haloFactor; },
    direction: dir,
  };
}
