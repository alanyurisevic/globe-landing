import "./ui/main.css";
import * as THREE from "three";
import { pickTier, shouldDrop } from "./engine/tiers.js";
import { createDebug } from "./engine/debug.js";
import { rotationToFace, sunOnLimb } from "./engine/math.js";
import { resolvePreset, layoutFor } from "./engine/presets.js";
import { createEarth } from "./scene/earth.js";
import { createAtmosphere } from "./scene/atmosphere.js";
import { createClouds } from "./scene/clouds.js";
import { createStars, createParallax } from "./scene/stars.js";
import { createSun } from "./scene/sun.js";

const params = new URLSearchParams(location.search);
const root = document.querySelector("[data-gj-root]");
const canvas = document.querySelector(".gj-canvas");
const debug = createDebug(params.has("debug"));
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(`--gj-${name}`).trim();
  return {
    atmosphere: v("atmosphere"),
    cityLight: v("city-light"),
    sun: v("sun"),
    star: v("star"),
    yellow: v("yellow"),
    space: v("space"),
  };
}

function webglAvailable() {
  try {
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}

if (!root || !webglAvailable()) {
  document.documentElement.classList.add("no-webgl");
} else {
  start();
}

function start() {
  const tier = pickTier({ width: innerWidth, cores: navigator.hardwareConcurrency, override: params.get("tier") });
  const colors = readColors();
  const seed = Number(root.dataset.gjSeed) || 7;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(colors.space, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
  camera.position.set(0, 0, 3.2);

  const globe = new THREE.Group();
  scene.add(globe);

  const manager = new THREE.LoadingManager();
  const loader = new THREE.TextureLoader(manager);
  const tex = (name, srgb) => {
    const t = loader.load(`/textures/${name}-${tier.textures}.webp`, undefined, undefined, () => debug.warn(`texture failed: ${name}`));
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const textures = { day: tex("earth-day", true), night: tex("earth-night", false), water: tex("earth-water", false) };
  const earth = createEarth({ textures, colors, segments: tier.name === "high" ? 160 : 96 });
  globe.add(earth.mesh);
  const atmosphere = createAtmosphere({ colors });
  scene.add(atmosphere.mesh);
  const clouds = tier.clouds ? createClouds() : null;
  if (clouds) globe.add(clouds.mesh);

  const stars = createStars({ count: tier.stars, seed, color: colors.star });
  scene.add(stars.group);
  const parallax = createParallax();

  const sun = createSun({ colors });
  scene.add(sun.group, sun.light);

  // Earth fades in once its textures load; HTML and stars come first.
  const fade = { value: 0, target: 0 };
  manager.onLoad = () => {
    fade.target = 1;
    debug.set({ textures: "loaded" });
  };

  let frame = [0, 0];
  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, tier.dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -frame[0] * w, -frame[1] * h, w, h);
    camera.updateProjectionMatrix();
    stars.uniforms.uPixelRatio.value = dpr;
    debug.set({ tier: tier.name, dpr: dpr.toFixed(2), viewport: `${w}×${h}` });
  }

  function applyPreset(p) {
    const r = rotationToFace(p.face.lat, p.face.lon);
    globe.rotation.set(r.x, r.y, 0);
    const layout = layoutFor(innerWidth, innerHeight);
    const distance = p.distance[layout];
    const sunDir = new THREE.Vector3(...(Array.isArray(p.sun) ? p.sun : sunOnLimb(distance, p.sun.limb, p.sun.factor)));
    sun.setDirection(sunDir);
    earth.uniforms.uSunDir.value.copy(sunDir);
    atmosphere.uniforms.uSunDir.value.copy(sunDir);
    if (clouds) clouds.uniforms.uSunDir.value.copy(sunDir);
    earth.uniforms.uCityBoost.value = p.cityBoost;
    camera.fov = p.fov[layout];
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    frame = p.frame[layout];
    resize();
    debug.set({ preset: firstPreset, layout, camera: camera.position.z.toFixed(2) });
  }

  const firstPreset = root.querySelector("[data-gj-chapter]")?.dataset.gjPreset ?? "orbit";
  applyPreset(resolvePreset(firstPreset, debug.warn));

  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => applyPreset(resolvePreset(firstPreset)), 120);
  });
  addEventListener(
    "pointermove",
    (e) => parallax.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1),
    { passive: true },
  );
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    debug.contextLost();
  });

  const clock = new THREE.Clock();
  const startedAt = performance.now();
  let probed = false;
  renderer.setAnimationLoop((now) => {
    const t = clock.getElapsedTime();
    const still = reducedMotion.matches;
    fade.value += (fade.target - fade.value) * 0.05;
    earth.uniforms.uOpacity.value = fade.value;
    atmosphere.uniforms.uOpacity.value = fade.value;
    sun.setOpacity(Math.max(0.15, fade.value));
    if (clouds) {
      clouds.uniforms.uOpacity.value = fade.value;
      clouds.uniforms.uTime.value = still ? 0 : t;
    }
    stars.uniforms.uTime.value = t;
    stars.uniforms.uTwinkle.value = still ? 0 : 1;
    parallax.step(stars.group, !still);
    renderer.render(scene, camera);
    debug.tick(now);

    // One-time 2 s probe after textures load (plan D-9).
    if (!probed && fade.target === 1 && now - startedAt > 2500) {
      probed = true;
      const { median } = debug.stats();
      debug.set({ probe: `${median.toFixed(1)} ms` });
      if (shouldDrop(tier, median)) debug.warn("probe: high tier too slow (tier switching lands in Step 7)");
    }
  });

  window.__gj = { renderer, scene, camera, globe, stats: debug.stats, tier: () => tier.name };
}
