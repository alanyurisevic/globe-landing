// Atmosphere halo: a slightly larger back-facing shell, brightest where it
// sits between the camera and the sun (forward scattering at dawn).
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPosW = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  uniform float uRadius;
  uniform float uLimb;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(cameraPosition - vPosW);
    vec3 l = normalize(uSunDir);
    // Back faces: 1 at the planet's limb, fading to 0 at the shell's edge.
    float edge = clamp(-dot(n, v) / uLimb, 0.0, 1.0);
    float glow = pow(edge, 3.5);
    // Daylit side of the shell.
    float lit = smoothstep(0.05, 0.6, dot(n, l));
    // Forward scatter: sun behind the planet lights up the rim towards it.
    float scatter = pow(max(dot(-v, l), 0.0), 40.0);
    vec3 col = uColor * glow * (0.06 + 0.6 * lit) + mix(uColor, uSunColor, 0.55) * glow * scatter * 3.0;
    gl_FragColor = vec4(col, 1.0) * uOpacity;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createAtmosphere({ colors, radius = 1.035 }) {
  const uniforms = {
    uColor: { value: new THREE.Color(colors.atmosphere) },
    uSunColor: { value: new THREE.Color(colors.yellow) },
    uSunDir: { value: new THREE.Vector3(1, 0, 0) },
    uOpacity: { value: 0 },
    uRadius: { value: radius },
    // |n·v| on the shell where it meets the planet's silhouette.
    uLimb: { value: Math.sqrt(1 - 1 / (radius * radius)) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 48), material);
  mesh.name = "atmosphere";
  return { mesh, uniforms };
}
