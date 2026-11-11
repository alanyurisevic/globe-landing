// Seeded starfield: points on a large sphere, mostly faint with a few bright
// ones, twinkling in the shader. The group tilts slightly with the cursor.
import * as THREE from "three";
import { seededRandom } from "../engine/math.js";

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBright;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 1.0 - uTwinkle * 0.35 * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 40.0));
    vAlpha = aBright * tw;
    gl_PointSize = aSize * uPixelRatio;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function createStars({ count, seed = 7, radius = 90, color }) {
  const rand = seededRandom(seed);
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const bright = new Float32Array(count);
  // A faint Milky Way: ~35% of the stars crowd a tilted band around the sky.
  const band = new THREE.Vector3(0.35, 1, -0.25).normalize(); // the band's pole
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5; // cheap bell curve in −1..1
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const inBand = rand() < 0.35;
    // Uniform on a sphere.
    const u = rand() * 2 - 1;
    const t = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    v.set(r * Math.cos(t), u, r * Math.sin(t));
    if (inBand) {
      // Squash toward the band's plane: remove most of the component along its pole.
      const along = v.dot(band);
      v.addScaledVector(band, -along + gauss() * 0.12).normalize();
    }
    pos.set([v.x * radius, v.y * radius, v.z * radius], i * 3);
    const big = rand() < 0.035;
    size[i] = big ? 2.8 + rand() * 1.8 : inBand ? 0.9 + rand() * 1.0 : 1.1 + rand() * 1.5;
    bright[i] = big ? 0.9 + rand() * 0.1 : inBand ? 0.22 + rand() * 0.35 : 0.35 + rand() * 0.55;
    phase[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aBright", new THREE.BufferAttribute(bright, 1));
  const uniforms = {
    uTime: { value: 0 }, uPixelRatio: { value: 1 }, uTwinkle: { value: 1 },
    uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, material);
  points.name = "stars";
  const group = new THREE.Group();
  group.add(points);
  return { group, uniforms, positions: pos };
}

/** Cursor parallax: eases the star group toward a tilt of at most maxDeg. */
export function createParallax({ maxDeg = 1.5, ease = 0.04 } = {}) {
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  const max = (maxDeg * Math.PI) / 180;
  return {
    setPointer(nx, ny) { target.x = ny * max; target.y = nx * max; },
    step(obj, enabled = true) {
      const tx = enabled ? target.x : 0, ty = enabled ? target.y : 0;
      current.x += (tx - current.x) * ease;
      current.y += (ty - current.y) * ease;
      obj.rotation.x = current.x;
      obj.rotation.y = current.y;
    },
  };
}
