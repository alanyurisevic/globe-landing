// Standalone entry: bundles GSAP and starts one journey (plan D-15, D-20).
// Owns the lifecycle: tier downgrade, WebGL context loss and restore, and the
// still-image fallback when WebGL or the Earth textures aren't available.
import "./ui/main.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createJourney } from "./engine/journey.js";
import { setupNav, setupForm } from "./ui/page.js";
import { setupReveals } from "./ui/reveal.js";
import { setupScrollHint } from "./ui/scroll-hint.js";

setupNav(document.querySelector(".gj-nav"));
setupForm(document.querySelector(".gj-form"));
setupScrollHint(document.querySelector(".gj-scroll-hint"));

gsap.registerPlugin(ScrollTrigger);
// Phone toolbars resize the viewport while scrolling; don't re-measure for that.
ScrollTrigger.config({ ignoreMobileResize: true });
setupReveals(gsap, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });

const html = document.documentElement;
const roots = document.querySelectorAll("[data-gj-root]");
const canvas = document.querySelector(".gj-canvas");

function webglAvailable() {
  try {
    return !!canvas?.getContext("webgl2");
  } catch {
    return false;
  }
}

function fallback(reason) {
  html.classList.add("no-webgl");
  html.dataset.gjFallback = reason;
}

let journey = null;
let tierOverride;

function start() {
  journey?.destroy();
  journey = createJourney(roots[0], {
    gsap, ScrollTrigger, canvas, tierOverride,
    onTooSlow() {
      if (tierOverride === "low") return;
      tierOverride = "low";
      requestAnimationFrame(start);
    },
    onFatal(reason) {
      if (reason === "context-lost") {
        html.classList.add("gj-context-lost");
        return; // wait for webglcontextrestored below
      }
      journey?.destroy();
      journey = null;
      fallback(reason);
    },
  });
  window.__gj = journey;
}
// Testing hook for scripts/check-resilience.ts (restart the engine in place).
window.__gjRestart = () => start();

if (roots.length > 1) console.warn("[globe-journey] more than one journey on the page; only the first is animated");

if (!roots.length || !webglAvailable()) {
  fallback("no-webgl");
} else {
  canvas.addEventListener("webglcontextrestored", () => {
    html.classList.remove("gj-context-lost");
    start();
  });
  start();
}
