// Standalone entry: bundles GSAP and starts one journey (plan D-15, D-20).
import "./ui/main.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountJourney } from "./engine/lifecycle.js";
import { setupNav, setupForm } from "./ui/page.js";
import { setupReveals } from "./ui/reveal.js";
import { setupMorning } from "./ui/morning.js";
import { setupScrollHint } from "./ui/scroll-hint.js";
import { setupProgress } from "./ui/progress.js";

setupNav(document.querySelector(".gj-nav"));
setupForm(document.querySelector(".gj-form"));
setupMorning(document.querySelector("[data-gj-root]"), document.querySelector(".gj-now"));
setupProgress(document.querySelector("[data-gj-root]"));
setupScrollHint(document.querySelector(".gj-scroll-hint"));

gsap.registerPlugin(ScrollTrigger);
// Phone toolbars resize the viewport while scrolling; don't re-measure for that.
ScrollTrigger.config({ ignoreMobileResize: true });
setupReveals(gsap, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });

const roots = document.querySelectorAll("[data-gj-root]");
if (roots.length > 1) console.warn("[globe-journey] more than one journey on the page; only the first is animated");
if (roots.length) {
  mountJourney(roots[0], { gsap, ScrollTrigger, canvas: document.querySelector(".gj-canvas") });
}
