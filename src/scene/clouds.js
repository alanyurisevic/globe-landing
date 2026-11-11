// Procedural clouds (no NASA cloud texture is available any more): 3D value
// noise fbm on the sphere normal, lit by the sun, drifting slowly. High tier only.
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vPosW;
  void main() {
    vObj = normalize(position);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPosW = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vPosW;

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }

  void main() {
    vec3 p = vObj * 2.6 + vec3(uTime * 0.004, 0.0, uTime * 0.002);
    // Warp for streakier, weather-like shapes; thin out near the poles.
    float w = fbm(p + fbm(p * 1.7) * 1.4);
    float lat = abs(vObj.y);
    float cover = smoothstep(0.52, 0.78, w) * (1.0 - smoothstep(0.75, 0.95, lat) * 0.6);
    vec3 n = normalize(vNormalW);
    float ndl = dot(n, normalize(uSunDir));
    float lit = smoothstep(-0.07, 0.25, ndl);
    vec3 col = vec3(1.0) * (0.04 + 0.96 * lit);
    gl_FragColor = vec4(col, cover * 0.55 * uOpacity * (0.15 + 0.85 * lit));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createClouds({ radius = 1.006 } = {}) {
  const uniforms = { uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uOpacity: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 48), material);
  mesh.name = "clouds";
  return { mesh, uniforms };
}
