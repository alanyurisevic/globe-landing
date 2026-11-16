// Lens flare: drawn as a flat overlay after the 3D scene, in screen space.
// At the sun sits a soft starburst and a thin horizontal (anamorphic) streak;
// ghost discs and one hexagon run along the line from the sun through the
// centre of the screen, the way reflections inside a real lens line up.
// Colours follow the page palette (amber, sky, sun white); no violet.
// Its strength follows how visible the sun is (fades behind the Earth and as
// the sun leaves the frame), so the overlay never flares over a hidden sun.
import * as THREE from "three";

function canvasTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const discTexture = () => canvasTexture(128, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(255,255,255,0.35)");
  grad.addColorStop(0.75, "rgba(255,255,255,0.5)");
  grad.addColorStop(0.9, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
});

const hexTexture = () => canvasTexture(128, (g, s) => {
  g.translate(s / 2, s / 2);
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    g.lineTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44);
  }
  g.closePath();
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fill();
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = s * 0.03; g.stroke();
});

const burstTexture = () => canvasTexture(256, (g, s) => {
  g.translate(s / 2, s / 2);
  g.globalCompositeOperation = "lighter";
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    const len = s * (i % 2 ? 0.28 : 0.48);
    const grad = g.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.save();
    g.rotate((Math.PI * 2 * i) / rays);
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(0, -s * 0.008); g.lineTo(len, 0); g.lineTo(0, s * 0.008); g.fill();
    g.restore();
  }
});

const streakTexture = () => canvasTexture(256, (g, s) => {
  const grad = g.createLinearGradient(0, 0, s, 0);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.5, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, s / 2 - s * 0.02, s, s * 0.04);
});

// Ghosts: t is the position along sun → centre (1 = screen centre, >1 beyond it).
const GHOSTS = [
  { t: 0.35, size: 0.05, color: "#F5B14C", opacity: 0.22, tex: "disc" },
  { t: 0.62, size: 0.11, color: "#9CC8FF", opacity: 0.14, tex: "hex" },
  { t: 0.9, size: 0.035, color: "#FFF6D6", opacity: 0.3, tex: "disc" },
  { t: 1.25, size: 0.16, color: "#7DB7FF", opacity: 0.1, tex: "disc" },
  { t: 1.55, size: 0.07, color: "#F5B14C", opacity: 0.16, tex: "hex" },
  { t: 1.9, size: 0.24, color: "#7DB7FF", opacity: 0.07, tex: "disc" },
];

export function createFlare() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const textures = { disc: discTexture(), hex: hexTexture(), burst: burstTexture(), streak: streakTexture() };
  const sprite = (tex, color, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures[tex], color: new THREE.Color(color), transparent: true,
      depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    s.userData.base = opacity;
    scene.add(s);
    return s;
  };
  const burst = sprite("burst", "#FFF6D6", 0.8);
  const streak = sprite("streak", "#FFD9A0", 0.3);
  const ghosts = GHOSTS.map((g) => ({ ...g, s: sprite(g.tex, g.color, g.opacity) }));
  const ndc = new THREE.Vector3();
  let aspect = 1;

  return {
    scene, camera,
    resize(w, h) {
      aspect = w / h;
      Object.assign(camera, { left: -aspect, right: aspect, top: 1, bottom: -1 });
      camera.updateProjectionMatrix();
    },
    /** sunWorld: the sun's position; strength 0..1 from the scene (visibility × fade). */
    update(sunWorld, viewCamera, strength, time = 0) {
      ndc.copy(sunWorld).project(viewCamera);
      const behind = ndc.z > 1;
      // Fade as the sun nears and leaves the frame edge.
      const edge = Math.max(Math.abs(ndc.x), Math.abs(ndc.y));
      const k = behind ? 0 : strength * THREE.MathUtils.clamp((1.35 - edge) / 0.45, 0, 1);
      scene.visible = k > 0.002;
      if (!scene.visible) return;
      const x = ndc.x * aspect, y = ndc.y;
      // Ghosts grow a little brighter as the sun moves away from the centre.
      const off = Math.min(1, Math.hypot(x, y) / 1.2);

      burst.position.set(x, y, 0);
      burst.scale.setScalar(0.55);
      burst.material.rotation = time * 0.03 + x * 0.6;
      burst.material.opacity = burst.userData.base * k;

      streak.position.set(x, y, 0);
      streak.scale.set(1.5, 0.4, 1);
      streak.material.opacity = streak.userData.base * k;

      for (const g of ghosts) {
        g.s.position.set(x - x * g.t, y - y * g.t, 0);
        g.s.scale.setScalar(g.size * 2);
        g.s.material.opacity = g.s.userData.base * k * (0.5 + 0.5 * off);
      }
    },
    dispose() {
      for (const t of Object.values(textures)) t.dispose();
      scene.traverse((o) => o.material?.dispose());
    },
  };
}
