// Branching arcs from one origin city: thin tubes lifted above the surface in
// proportion to distance, drawn in over progress, sky blue at the base fading
// to amber at the tip. Each arc has a soft additive glow sleeve, light pulses
// that keep running outward once it is drawn, and a ripple that spreads across
// the globe where it lands. A slower ripple marks the origin.
import * as THREE from "three";
import { latLonToVector3 } from "../engine/math.js";
import { arcDraw, waveOf } from "./staging.js";

/** Points along a great-circle arc from a to b, lifted by a sine bump. Pure. */
export function arcPoints(a, b, segments = 64) {
  const va = new THREE.Vector3(...latLonToVector3(a.lat, a.lon));
  const vb = new THREE.Vector3(...latLonToVector3(b.lat, b.lon));
  const angle = va.angleTo(vb);
  const lift = 0.04 + 0.32 * (angle / Math.PI);
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = slerp(va, vb, angle, t);
    pts.push(p.multiplyScalar(1.004 + lift * Math.sin(Math.PI * t)));
  }
  return { points: pts, angle, lift };
}

function slerp(a, b, angle, t) {
  if (angle < 1e-6) return a.clone();
  const s = Math.sin(angle);
  return a.clone().multiplyScalar(Math.sin((1 - t) * angle) / s).add(b.clone().multiplyScalar(Math.sin(t * angle) / s));
}

const vertex = /* glsl */ `
  varying float vT;
  varying float vFace;
  void main() {
    vT = uv.x;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // 1 where the tube faces the camera, 0 at its silhouette: soft edges.
    vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  uniform vec3 uStart;
  uniform vec3 uEnd;
  uniform float uDraw;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;
  uniform float uGlow;
  varying float vT;
  varying float vFace;
  void main() {
    if (vT > uDraw) discard;
    vec3 col = mix(uStart, uEnd, smoothstep(0.0, 1.0, vT));
    // Brighter right at the drawing tip.
    float tip = smoothstep(uDraw - 0.12, uDraw, vT) * step(uDraw, 0.999);
    // Two pulses travelling outward, each a bright head with a fading tail.
    float pulse = 0.0;
    for (int k = 0; k < 2; k++) {
      float head = fract(uTime * 0.28 + uSeed + float(k) * 0.5);
      float d = head - vT;
      pulse += step(0.0, d) * exp(-d * 18.0) * smoothstep(0.0, 0.05, head) * smoothstep(1.0, 0.92, head);
    }
    pulse = min(pulse, 1.0) * step(0.999, uDraw);
    float hot = max(tip, pulse);
    col = mix(col, vec3(1.0, 0.96, 0.82), hot * 0.75);
    float a;
    if (uGlow > 0.5) {
      a = pow(vFace, 2.5) * (0.22 + 0.6 * hot);
    } else {
      a = 0.7 + 0.3 * hot;
    }
    gl_FragColor = vec4(col, uOpacity * a);
    #include <colorspace_fragment>
  }
`;

function rippleTexture() {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.8, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const Z = new THREE.Vector3(0, 0, 1);
/** A flat ring lying on the globe at a city, so it never clips like a billboard. */
function ripple(city, map, color) {
  const n = new THREE.Vector3(...latLonToVector3(city.lat, city.lon)).normalize();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
  );
  mesh.position.copy(n).multiplyScalar(1.009);
  mesh.quaternion.setFromUnitVectors(Z, n);
  mesh.renderOrder = 4;
  return mesh;
}

export function createArcs({ origin, destinations, colors, waves = 3 }) {
  const group = new THREE.Group();
  group.name = "arcs";
  const map = rippleTexture();
  const sorted = destinations
    .filter((d) => d.id !== origin.id)
    .map((d) => ({ d, ...arcPoints(origin, d) }))
    .sort((x, y) => x.angle - y.angle);
  const material = (i, glow) => new THREE.ShaderMaterial({
    uniforms: {
      uStart: { value: new THREE.Color(colors.arcStart) },
      uEnd: { value: new THREE.Color(colors.arcEnd) },
      uDraw: { value: 0 },
      uOpacity: { value: 1 },
      uTime: { value: 0 },
      uSeed: { value: (i * 0.37) % 1 },
      uGlow: { value: glow ? 1 : 0 },
    },
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
    blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const arcs = sorted.map(({ d, points }, i) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.0045, 6, false), material(i, false));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.016, 8, false), material(i, true));
    const land = ripple(d, map, new THREE.Color(colors.arcEnd));
    group.add(glow, core, land);
    return { city: d, core, glow, land, wave: waveOf(i, sorted.length, waves), seed: i * 0.37 };
  });
  const source = ripple(origin, map, new THREE.Color(colors.arcStart).lerp(new THREE.Color("#ffffff"), 0.35));
  group.add(source);

  return {
    group,
    arcs,
    /** progress 0..1 draws the arcs in waves; time runs the pulses and ripples. */
    update(progress, time = 0, still = false) {
      const tm = still ? 0 : time;
      for (const a of arcs) {
        const draw = arcDraw(progress, a.wave, waves);
        for (const m of [a.core, a.glow]) {
          m.material.uniforms.uDraw.value = draw;
          m.material.uniforms.uTime.value = still ? 0.6 : tm;
          m.visible = draw > 0.001;
        }
        // Landing ripple: a burst as the arc arrives, then a gentle repeat.
        const landed = THREE.MathUtils.smoothstep(draw, 0.97, 1);
        const phase = still ? 0.4 : (tm * 0.45 + a.seed) % 1;
        a.land.visible = landed > 0;
        a.land.scale.setScalar(0.03 + 0.11 * phase);
        a.land.material.opacity = landed * (1 - phase) * 0.9;
      }
      const on = THREE.MathUtils.smoothstep(progress, 0, 0.08);
      const ph = still ? 0.4 : (tm * 0.3) % 1;
      source.visible = on > 0;
      source.scale.setScalar(0.04 + 0.2 * ph);
      source.material.opacity = on * (1 - ph) * 0.8;
    },
    dispose() {
      map.dispose();
      for (const a of arcs) {
        for (const m of [a.core, a.glow, a.land]) { m.geometry.dispose(); m.material.dispose(); }
      }
      source.geometry.dispose(); source.material.dispose();
    },
  };
}
