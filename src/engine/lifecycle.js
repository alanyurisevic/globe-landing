// Mounts one journey and owns its lifecycle: tier downgrade on a slow probe,
// WebGL context loss and restore, and the still-image fallback when WebGL or
// the Earth textures aren't available. Shared by the standalone page and the
// Drupal behavior.
import { createJourney } from "./journey.js";

export function webglAvailable(canvas) {
  try {
    return !!canvas?.getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Pure: where to put the page after load. Only reloads and back/forward
 * restore, and only when the browser didn't already (it lands at the top on
 * some CMS pages).
 */
export function scrollToRestore({ navType, currentY, savedY }) {
  if (navType !== "reload" && navType !== "back_forward") return null;
  if (currentY > 10 || !(savedY > 0)) return null;
  return savedY;
}

const SCROLL_KEY = () => `gj-scroll:${location.pathname}`;

function restoreScroll() {
  try {
    addEventListener("pagehide", () => sessionStorage.setItem(SCROLL_KEY(), String(Math.round(scrollY))));
    const navType = performance.getEntriesByType("navigation")[0]?.type;
    const y = scrollToRestore({ navType, currentY: scrollY, savedY: Number(sessionStorage.getItem(SCROLL_KEY())) });
    if (y !== null) scrollTo(0, y);
  } catch {
    // Storage blocked (private mode, sandboxed preview): the browser's own restore is all we get.
  }
}

export function mountJourney(root, { gsap, ScrollTrigger, canvas, textureBase }) {
  const html = document.documentElement;
  const fallback = (reason) => {
    html.classList.add("no-webgl");
    html.dataset.gjFallback = reason;
  };
  let journey = null;
  let tierOverride;
  let alive = true;

  function start() {
    journey?.destroy();
    journey = createJourney(root, {
      gsap, ScrollTrigger, canvas, textureBase, tierOverride,
      onTooSlow() {
        if (tierOverride === "low") return;
        tierOverride = "low";
        requestAnimationFrame(() => alive && start());
      },
      onFatal(reason) {
        if (reason === "context-lost") {
          html.classList.add("gj-context-lost");
          return; // wait for webglcontextrestored
        }
        journey?.destroy();
        journey = null;
        fallback(reason);
      },
    });
    window.__gj = journey;
  }

  const onRestored = () => {
    html.classList.remove("gj-context-lost");
    if (alive) start();
  };

  restoreScroll();

  if (!webglAvailable(canvas)) {
    fallback("no-webgl");
  } else {
    canvas.addEventListener("webglcontextrestored", onRestored);
    start();
  }
  // Testing hook for scripts/check-resilience.ts.
  window.__gjRestart = () => alive && start();

  return {
    get journey() { return journey; },
    destroy() {
      alive = false;
      canvas.removeEventListener("webglcontextrestored", onRestored);
      journey?.destroy();
      journey = null;
    },
  };
}
