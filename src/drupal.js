// Drupal entry (plan D-15): built as one IIFE with GSAP left out. GSAP and
// ScrollTrigger come from annnimate's libraries (annnimate/gsap,
// annnimate/scrolltrigger, 3.15.1) as window globals. One journey per page
// (D-20); a Drupal behavior mounts it with once() and tears it down on detach,
// so BigPipe and AJAX re-attaches are safe.
import "./ui/journey.css";
import { mountJourney } from "./engine/lifecycle.js";
import { setupReveals } from "./ui/reveal.js";
import { setupMorning } from "./ui/morning.js";
import { setupScrollHint } from "./ui/scroll-hint.js";
import { setupNav } from "./ui/page.js";
import { setupProgress } from "./ui/progress.js";

const EXPECTED_GSAP = "3.15.1";

(function (Drupal, once) {
  const mounted = new Map();

  Drupal.behaviors.globeJourney = {
    attach(context) {
      const { gsap, ScrollTrigger } = window;
      if (!gsap || !ScrollTrigger) {
        console.warn("[globe-journey] GSAP or ScrollTrigger missing; check the annnimate/gsap and annnimate/scrolltrigger libraries");
        return;
      }
      for (const root of once("globe-journey", "[data-gj-root]", context)) {
        if (mounted.size) {
          console.warn("[globe-journey] more than one journey on the page; only the first is animated");
          root.classList.add("gj-static");
          continue;
        }
        if (gsap.version !== EXPECTED_GSAP) console.warn(`[globe-journey] expected GSAP ${EXPECTED_GSAP}, found ${gsap.version}`);
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });
        document.documentElement.classList.add("gj-page");
        setupReveals(gsap, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });
        setupMorning(root, root.querySelector(".gj-now"));
        setupScrollHint(root.querySelector(".gj-scroll-hint"));
        // The journey's own bar sits under the site header; it may hide only once it has reached the top.
        setupNav(root.querySelector(".gj-nav--embedded"), {
          offset: () => root.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--drupal-displace-offset-top")) || 0) + 80,
        });
        setupProgress(root);
        mounted.set(root, mountJourney(root, {
          gsap, ScrollTrigger,
          canvas: root.querySelector(".gj-canvas"),
          textureBase: root.dataset.gjTextureBase,
        }));
      }
    },
    detach(context, settings, trigger) {
      if (trigger !== "unload") return;
      for (const root of once.remove("globe-journey", "[data-gj-root]", context)) {
        mounted.get(root)?.destroy();
        mounted.delete(root);
      }
    },
  };
})(window.Drupal, window.once);
