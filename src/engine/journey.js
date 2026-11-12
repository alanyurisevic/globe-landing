// Globe Journey engine. One instance per [data-gj-root] (plan D-20): one
// fixed canvas, one camera, one scroll-scrubbed progress value that samples
// the keyframes built from the chapters in DOM order.
import * as THREE from "three";
import { pickTier, shouldDrop, renderDpr } from "./tiers.js";
import { createDebug } from "./debug.js";
import { rotationToFace, sunSeenAngle, haloVisibility } from "./math.js";
import { layoutFor, sceneStateFor } from "./presets.js";
import { readContract, validateContract } from "./contract.js";
import { spansFromLayout, progressCentred, insertStops, buildKeyframes, sampleKeyframes, chapterAt, power2InOut } from "./keyframes.js";

/** Where the globe faces for one tour stop: the city, tilted a little less toward the pole so it isn't foreshortened. */
export const tourFace = (city) => ({ lat: city.lat * 0.75, lon: city.lon });
import { createEarth } from "../scene/earth.js";
import { createAtmosphere } from "../scene/atmosphere.js";
import { createClouds } from "../scene/clouds.js";
import { createStars, createParallax } from "../scene/stars.js";
import { createSun } from "../scene/sun.js";
import { createFlare } from "../scene/flare.js";
import { createPins } from "../scene/pins.js";
import { createArcs } from "../scene/arcs.js";
import { createMoon } from "../scene/moon.js";
import { setupCounters } from "../ui/counters.js";

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(`--gj-${name}`).trim();
  return {
    atmosphere: v("atmosphere"), cityLight: v("city-light"), sun: v("sun"), star: v("star"),
    yellow: v("yellow"), space: v("space"), pin: v("pin"), arcStart: v("arc-start"), arcEnd: v("arc-end"),
  };
}

export function createJourney(root, { gsap, ScrollTrigger, canvas, textureBase = "/textures/", params = new URLSearchParams(location.search), tierOverride, onTooSlow, onFatal }) {
  const debug = createDebug(params.has("debug"));
  const reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const contract = validateContract(readContract(root));
  contract.warnings.forEach((w) => debug.warn(w));

  const tier = pickTier({ width: innerWidth, cores: navigator.hardwareConcurrency, override: tierOverride ?? params.get("tier") });
  document.documentElement.dataset.gjTier = tier.name;
  const colors = readColors();
  const cleanups = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };

  // --- Renderer and scene -------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(colors.space, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 400);
  scene.add(new THREE.AmbientLight(0xffffff, 0.04));

  const globe = new THREE.Group();
  scene.add(globe);

  const manager = new THREE.LoadingManager();
  const loader = new THREE.TextureLoader(manager);
  const textures = [];
  const tex = (file, srgb) => {
    // The Earth can't be drawn without its day or night map: hand over to the still-image fallback.
    const t = loader.load(`${textureBase}${file}`, undefined, undefined, () => { debug.warn(`texture failed: ${file}`); if (/earth-(day|night)/.test(file)) onFatal?.("texture"); });
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    textures.push(t);
    return t;
  };
  const earth = createEarth({
    textures: { day: tex(`earth-day-${tier.textures}.webp`, true), night: tex(`earth-night-${tier.textures}.webp`), water: tex(`earth-water-${tier.textures}.webp`) },
    colors, segments: tier.name === "high" ? 160 : 96,
  });
  globe.add(earth.mesh);
  const atmosphere = createAtmosphere({ colors });
  scene.add(atmosphere.mesh);
  const clouds = tier.clouds ? createClouds({ renderer }) : null;
  if (clouds) globe.add(clouds.mesh);
  const stars = createStars({ count: tier.stars, seed: contract.seed, color: colors.star });
  scene.add(stars.group);
  const parallax = createParallax();
  const sun = createSun({ colors });
  scene.add(sun.group, sun.light);
  const flare = createFlare();

  const regionCities = contract.chapters.filter((c) => c.preset === "region").flatMap((c) => c.cities);
  const pins = regionCities.length ? createPins({ cities: regionCities, colors }) : null;
  if (pins) globe.add(pins.group);
  const arcsChapter = contract.chapters.find((c) => c.preset === "arcs" && c.origin);
  const arcs = arcsChapter ? createArcs({ origin: arcsChapter.origin, destinations: contract.cities, colors }) : null;
  if (arcs) globe.add(arcs.group);
  const moon = contract.moon && contract.chapters.some((c) => c.preset === "moon") ? createMoon({ texture: tex("moon.webp", true) }) : null;
  if (moon) scene.add(moon.mesh);

  const stats = contract.chapters.flatMap((c) => c.stats);
  const counters = setupCounters(stats, gsap, { reducedMotion: reducedMQ.matches });

  const fade = { value: 0, target: 0 };
  manager.onLoad = () => { fade.target = 1; debug.set({ textures: "loaded" }); };

  // --- Keyframes ----------------------------------------------------------
  let layout = layoutFor(innerWidth, innerHeight);
  let spans = [];
  let frames = [];
  let holds = [];
  function rebuild() {
    layout = layoutFor(innerWidth, innerHeight);
    const rootTop = root.getBoundingClientRect().top + scrollY;
    const vh = innerHeight;
    const rootH = root.offsetHeight;
    const docTop = (el) => el.getBoundingClientRect().top + scrollY - rootTop;
    spans = spansFromLayout(
      contract.chapters.map((c) => docTop(c.el)),
      contract.chapters.map((c) => c.el.offsetHeight),
      vh, rootH,
    );
    const states = contract.chapters.map((c) => sceneStateFor(c.preset, c, layout, contract.cities));
    ({ frames, holds } = buildKeyframes(states, spans));
    // Region chapters tour their cities: the globe faces each city while its card is centred.
    contract.chapters.forEach((c, i) => {
      if (c.preset !== "region" || c.cities.length < 2) return;
      const n = c.cities.length;
      const stops = c.cities.map((city, k) => {
        const r = city.el.getBoundingClientRect();
        const at = progressCentred(r.top + scrollY - rootTop + r.height / 2, vh, rootH);
        // The camera drifts a few degrees across the tour so the stars keep moving between stops.
        return { at, state: { ...states[i], ...tourFace(city), camYaw: states[i].camYaw + (k - (n - 1) / 2) * 6 } };
      });
      frames = insertStops(frames, spans[i], holds[i], stops, i);
      holds[i] = [stops[0].at, stops[stops.length - 1].at].sort((x, y) => x - y);
    });
    debug.set({ layout, chapters: contract.chapters.map((c) => c.preset).join(" → ") });
  }
  rebuild();

  // --- Scroll -------------------------------------------------------------
  const progress = { t: 0 };
  const tween = gsap.to(progress, {
    t: 1, ease: "none",
    scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 1, onRefresh: rebuild },
  });
  const st = tween.scrollTrigger;
  // A reload or back/forward mid-page lands on the right scene, no fly-in.
  const snapToScroll = () => { ScrollTrigger.refresh(); progress.t = st.progress; st.getTween?.()?.progress(1); };
  if (document.fonts?.ready) document.fonts.ready.then(snapToScroll); else snapToScroll();
  on(window, "pageshow", (e) => { if (e.persisted) snapToScroll(); });

  let resizeTimer;
  // Phone toolbars change the height by ~100 px while scrolling; the canvas is sized in lvh, so ignore those.
  let lastSize = [innerWidth, innerHeight];
  on(window, "resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const [w, h] = lastSize;
      if (innerWidth === w && Math.abs(innerHeight - h) < 160 && matchMedia("(pointer: coarse)").matches) return;
      lastSize = [innerWidth, innerHeight];
      resize();
      ScrollTrigger.refresh();
    }, 150);
  });
  on(window, "pointermove", (e) => parallax.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  // Context loss: stop drawing and let the page (main.js) rebuild once the browser restores it.
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); debug.contextLost(); renderer.setAnimationLoop(null); onFatal?.("context-lost"); });

  function resize() {
    const w = innerWidth, h = innerHeight;
    const dpr = renderDpr(tier, w, h, devicePixelRatio);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    flare.resize(w, h);
    stars.uniforms.uPixelRatio.value = dpr;
    debug.set({ tier: tier.name, dpr: dpr.toFixed(2), viewport: `${w}×${h}` });
  }
  resize();

  // --- Active chapter and city -------------------------------------------
  let activeChapter = -1;
  let activeCity = null;
  function updateActive(t) {
    const i = chapterAt(spans, t);
    if (i !== activeChapter) {
      activeChapter = i;
      contract.chapters.forEach((c, k) => c.el.toggleAttribute("data-gj-active", k === i));
      if (reducedMQ.matches) { canvas.style.opacity = "0"; requestAnimationFrame(() => (canvas.style.opacity = "")); }
    }
    activeCity = null;
    if (pins && contract.chapters[i]?.preset === "region") {
      let best = Infinity;
      const mid = innerHeight / 2;
      for (const c of regionCities) {
        const r = c.el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < best) { best = d; activeCity = c.id; }
      }
      regionCities.forEach((c) => c.el.toggleAttribute("data-gj-active", c.id === activeCity));
    }
  }

  // --- Apply state --------------------------------------------------------
  // The camera orbits the globe (yaw/pitch) and rolls. Everything that defines
  // the shot (globe facing, sun, Moon) is expressed relative to the camera and
  // turned with it, so the framing holds; only the starfield stays put, which
  // is what makes the stars sweep past as the camera moves.
  const sunDir = new THREE.Vector3();
  const camEuler = new THREE.Euler(0, 0, 0, "YXZ");
  const camQuat = new THREE.Quaternion();
  const faceQuat = new THREE.Quaternion();
  const faceEuler = new THREE.Euler(0, 0, 0, "XYZ");
  const DEG = Math.PI / 180;
  function apply(s) {
    camEuler.set(-s.camPitch * DEG, s.camYaw * DEG, 0, "YXZ");
    camQuat.setFromEuler(camEuler);

    const r = rotationToFace(s.lat, s.lon);
    faceQuat.setFromEuler(faceEuler.set(r.x, r.y, 0, "XYZ"));
    globe.quaternion.copy(camQuat).multiply(faceQuat);

    sunDir.set(s.sunX, s.sunY, s.sunZ).normalize().applyQuaternion(camQuat);
    sun.setDirection(sunDir);
    earth.uniforms.uSunDir.value.copy(sunDir);
    atmosphere.uniforms.uSunDir.value.copy(sunDir);
    if (clouds) clouds.uniforms.uSunDir.value.copy(sunDir);
    earth.uniforms.uCityBoost.value = s.cityBoost;
    moon?.place(camQuat, s.frameX < 0 ? -1 : 1);

    camera.position.set(0, 0, s.distance).applyQuaternion(camQuat);
    camera.up.set(0, 1, 0).applyQuaternion(camQuat);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(s.camRoll * DEG);
    camera.fov = s.fov;
    const w = innerWidth, h = innerHeight;
    camera.setViewOffset(w, h, -s.frameX * w, -s.frameY * h, w, h);
    camera.updateProjectionMatrix();
  }

  // --- Loop ---------------------------------------------------------------
  const started = performance.now();
  const startedAt = performance.now();
  let probed = false;
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
  io.observe(root);
  cleanups.push(() => io.disconnect());

  // force: render even when the tab is hidden (testing hook; see AGENTS.md).
  const frame = (now, force = false) => {
    if (!force && (!visible || document.hidden)) return;
    const time = (now - started) / 1000;
    const still = reducedMQ.matches;
    const t = progress.t;
    updateActive(t);

    // Reduced motion: no travel; show the active chapter's held scene.
    const sampleAt = still ? holds[activeChapter]?.[0] ?? t : t;
    const s = sampleKeyframes(frames, sampleAt, power2InOut, still ? 0 : 0.18);
    if (s) {
      apply(s);
      pins?.update(still ? Math.min(1, s.pins) : s.pins, activeCity, time, still, camera);
      arcs?.update(s.arcs, time, still);
      moon?.update(s.moon, time, still);
      debug.set({ t: t.toFixed(3), chapter: contract.chapters[activeChapter]?.id, camera: s.distance.toFixed(2), lat: s.lat.toFixed(1), lon: s.lon.toFixed(1) });
    }

    fade.value += (fade.target - fade.value) * 0.05;
    earth.uniforms.uOpacity.value = fade.value;
    atmosphere.uniforms.uOpacity.value = fade.value;
    // Halo fades out once the sun is well inside the Earth's disc (hidden behind it).
    const haloFactor = s ? haloVisibility(sunSeenAngle([s.sunX, s.sunY, s.sunZ].map((c, _, a) => c / Math.hypot(...a)), s.distance) / Math.asin(1 / s.distance)) : 1;
    sun.setOpacity(Math.max(0.15, fade.value), haloFactor);
    if (clouds) { clouds.uniforms.uOpacity.value = fade.value; clouds.uniforms.uTime.value = still ? 0 : time; }
    stars.uniforms.uTime.value = time;
    stars.uniforms.uTwinkle.value = still ? 0 : 1;
    parallax.step(stars.group, !still);
    renderer.render(scene, camera);
    // Lens flare overlay, drawn on top without clearing the frame.
    flare.update(sun.group.position, camera, Math.max(0, fade.value) * haloFactor, still ? 0 : time);
    if (flare.scene.visible) {
      renderer.autoClear = false;
      renderer.render(flare.scene, flare.camera);
      renderer.autoClear = true;
    }
    debug.tick(now);

    if (!probed && fade.target === 1 && now - startedAt > 2500) {
      probed = true;
      const { median } = debug.stats();
      debug.set({ probe: `${median.toFixed(1)} ms` });
      if (shouldDrop(tier, median)) { debug.warn(`probe: high tier too slow (${median.toFixed(1)} ms), switching to low`); onTooSlow?.(); }
    }
  };
  renderer.setAnimationLoop(frame);

  return {
    renderer, scene, camera, globe, contract,
    stats: debug.stats,
    /** Testing hook: jump to journey progress t (0..1) and render `frames` frames, even in a hidden tab. */
    renderAt(t, frames = 90) {
      progress.t = t;
      fade.value = fade.target;
      for (let i = 0; i < frames; i++) frame(performance.now(), true);
      return { chapter: contract.chapters[activeChapter]?.id, t };
    },
    tier: () => tier.name,
    state: () => ({ t: progress.t, chapter: contract.chapters[activeChapter]?.id, holds, spans }),
    destroy() {
      renderer.setAnimationLoop(null);
      st.kill();
      tween.kill();
      cleanups.forEach((f) => f());
      counters.destroy();
      flare.dispose();
      pins?.dispose(); arcs?.dispose(); moon?.dispose(); clouds?.dispose();
      textures.forEach((t) => t.dispose());
      scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      renderer.dispose();
      debug.dispose?.();
      document.documentElement.removeAttribute("data-gj-tier");
    },
  };
}
