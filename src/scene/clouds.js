// Procedural clouds (no NASA cloud texture is hosted any more). The noise is
// expensive, so it's baked ONCE into a 2048×1024 equirectangular texture on
// the GPU at startup; each frame just samples that texture, drifting slowly.
// High tier only.
import * as THREE from "three";

const bakeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const bakeFragment = /* glsl */ `
  varying vec2 vUv;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
  void main() {
    // uv → direction on the sphere, matching SphereGeometry's mapping.
    float lon = vUv.x * 6.28318530718;
    float lat = (vUv.y - 0.5) * 3.14159265359;
    vec3 d = vec3(-cos(lon) * cos(lat), sin(lat), sin(lon) * cos(lat));
    vec3 p = d * 2.6;
    float w = fbm(p + fbm(p * 1.7) * 1.4);
    float cover = smoothstep(0.52, 0.78, w) * (1.0 - smoothstep(0.75, 0.95, abs(d.y)) * 0.6);
    gl_FragColor = vec4(cover, cover, cover, 1.0);
  }
`;

function bakeCloudTexture(renderer, width = 2048, height = 1024) {
  const target = new THREE.WebGLRenderTarget(width, height, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  target.texture.wrapS = THREE.RepeatWrapping;
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: bakeVertex, fragmentShader: bakeFragment }));
  scene.add(quad);
  const cam = new THREE.Camera();
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(scene, cam);
  renderer.setRenderTarget(prev);
  quad.geometry.dispose();
  quad.material.dispose();
  return target;
}

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
    float cover = texture2D(uMap, vUv + vec2(uTime * 0.0006, 0.0)).r;
    float ndl = dot(normalize(vNormalW), normalize(uSunDir));
    float lit = smoothstep(-0.07, 0.25, ndl);
    vec3 col = vec3(1.0) * (0.04 + 0.96 * lit);
    gl_FragColor = vec4(col, cover * 0.38 * uOpacity * (0.15 + 0.85 * lit));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createClouds({ renderer, radius = 1.006 }) {
  const target = bakeCloudTexture(renderer);
  const uniforms = { uMap: { value: target.texture }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uOpacity: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 48), material);
  mesh.name = "clouds";
  return { mesh, uniforms, dispose: () => target.dispose() };
}
