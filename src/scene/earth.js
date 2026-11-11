// Earth: day/night shader with city lights, ocean glint and a surface rim.
// The terminator math mirrors src/engine/math.js (terminatorBlend).
import * as THREE from "three";
import { TERMINATOR_WIDTH } from "../engine/math.js";

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPosW = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uWater;
  uniform vec3 uSunDir;
  uniform vec3 uAtmosphere;
  uniform vec3 uCityLight;
  uniform float uCityBoost;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 l = normalize(uSunDir);
    vec3 v = normalize(cameraPosition - vPosW);
    float ndl = dot(n, l);

    float day = smoothstep(-${TERMINATOR_WIDTH.toFixed(3)}, ${TERMINATOR_WIDTH.toFixed(3)}, ndl);
    float nightSide = 1.0 - smoothstep(-${TERMINATOR_WIDTH.toFixed(3)}, ${TERMINATOR_WIDTH.toFixed(3)}, ndl + 0.04);

    vec3 dayCol = texture2D(uDay, vUv).rgb;
    float water = texture2D(uWater, vUv).r;

    // Soft diffuse with a little wrap so the lit edge doesn't go flat.
    float diffuse = clamp(ndl * 0.9 + 0.12, 0.0, 1.0);
    vec3 col = dayCol * diffuse * day;

    // Ocean glint, water only.
    vec3 h = normalize(l + v);
    float spec = pow(max(dot(n, h), 0.0), 220.0) * water * day;
    col += vec3(1.0, 0.92, 0.78) * spec * 0.22;

    // City lights on the dark side.
    float lights = texture2D(uNight, vUv).r;
    lights = pow(lights, 1.7) * 2.2;
    col += uCityLight * lights * nightSide * uCityBoost;

    // A faint moonlit floor so the night side keeps its shape.
    col += dayCol * 0.025 * (1.0 - day);

    // Atmosphere seen through the edge of the globe, stronger on the sun side.
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float sunSide = smoothstep(-0.35, 0.45, ndl);
    col += uAtmosphere * fres * (0.08 + 0.9 * sunSide);

    gl_FragColor = vec4(col, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createEarth({ textures, colors, segments = 128 }) {
  const uniforms = {
    uDay: { value: textures.day },
    uNight: { value: textures.night },
    uWater: { value: textures.water },
    uSunDir: { value: new THREE.Vector3(1, 0, 0) },
    uAtmosphere: { value: new THREE.Color(colors.atmosphere) },
    uCityLight: { value: new THREE.Color(colors.cityLight) },
    uCityBoost: { value: 1 },
    uOpacity: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, segments / 2), material);
  mesh.name = "earth";
  return { mesh, uniforms };
}
