// Standalone entry: bundles GSAP and starts one journey (plan D-15, D-20).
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
setupReveals(gsap, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });

const roots = document.querySelectorAll("[data-gj-root]");
const canvas = document.querySelector(".gj-canvas");

function webglAvailable() {
  try {
    return !!canvas?.getContext("webgl2");
  } catch {
    return false;
  }
}

if (roots.length > 1) console.warn("[globe-journey] more than one journey on the page; only the first is animated");

if (!roots.length || !webglAvailable()) {
  document.documentElement.classList.add("no-webgl");
} else {
  window.__gj = createJourney(roots[0], { gsap, ScrollTrigger, canvas });
}
