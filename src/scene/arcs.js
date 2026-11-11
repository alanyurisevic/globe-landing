// Branching arcs from one origin city: thin tubes lifted above the surface in
// proportion to distance, drawn in over progress, purple at the base fading
// to yellow at the tip.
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
  void main() {
    vT = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform vec3 uStart;
  uniform vec3 uEnd;
  uniform float uDraw;
  uniform float uOpacity;
  varying float vT;
  void main() {
    if (vT > uDraw) discard;
    // Brighter right at the drawing tip.
    float tip = smoothstep(uDraw - 0.12, uDraw, vT) * step(uDraw, 0.999);
    vec3 col = mix(uStart, uEnd, smoothstep(0.0, 1.0, vT));
    col = mix(col, vec3(1.0, 0.95, 0.7), tip * 0.6);
    gl_FragColor = vec4(col, uOpacity * (0.75 + 0.25 * tip));
    #include <colorspace_fragment>
  }
`;

export function createArcs({ origin, destinations, colors, waves = 3 }) {
  const group = new THREE.Group();
  group.name = "arcs";
  const sorted = destinations
    .filter((d) => d.id !== origin.id)
    .map((d) => ({ d, ...arcPoints(origin, d) }))
    .sort((x, y) => x.angle - y.angle);
  const arcs = sorted.map(({ d, points }, i) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 96, 0.0045, 6, false);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uStart: { value: new THREE.Color(colors.arcStart) },
        uEnd: { value: new THREE.Color(colors.arcEnd) },
        uDraw: { value: 0 },
        uOpacity: { value: 1 },
      },
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, material);
    group.add(mesh);
    return { city: d, mesh, wave: waveOf(i, sorted.length, waves) };
  });
  return {
    group,
    arcs,
    update(progress) {
      for (const a of arcs) {
        const draw = arcDraw(progress, a.wave, waves);
        a.mesh.material.uniforms.uDraw.value = draw;
        a.mesh.visible = draw > 0.001;
      }
    },
    dispose() {
      for (const a of arcs) { a.mesh.geometry.dispose(); a.mesh.material.dispose(); }
    },
  };
}
