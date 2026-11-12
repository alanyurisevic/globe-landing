// A thin scroll-progress rail on the right edge: a track that fills as the page
// scrolls, with one dot per chapter that turns yellow when that chapter is
// the one on screen. Built from the chapters in the DOM, so editors never
// touch it. Decorative only (aria-hidden): the headings carry the structure.

/** Pure: how far down the page we are, and which chapter is current. */
export function progressState({ scrollY, maxScroll, viewport, tops }) {
  const fraction = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
  const mid = scrollY + viewport / 2;
  let active = 0;
  tops.forEach((top, i) => { if (top <= mid) active = i; });
  return { fraction, active };
}

export function setupProgress(root) {
  const chapters = [...root.querySelectorAll("[data-gj-chapter]")];
  if (chapters.length < 2) return null;
  const rail = document.createElement("div");
  rail.className = "gj-progress";
  rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = `<span class="gj-progress__fill"></span>` + chapters.map(() => `<span class="gj-progress__dot"></span>`).join("");
  root.append(rail);
  const fill = rail.firstElementChild;
  const dots = [...rail.querySelectorAll(".gj-progress__dot")];

  let tops = [];
  let maxScroll = 0;
  const measure = () => {
    maxScroll = document.documentElement.scrollHeight - innerHeight;
    tops = chapters.map((c) => c.getBoundingClientRect().top + scrollY);
    // Each dot sits where its chapter starts along the page.
    dots.forEach((d, i) => d.style.setProperty("--at", maxScroll > 0 ? Math.min(1, tops[i] / maxScroll) : 0));
    update();
  };
  let queued = false;
  const update = () => {
    queued = false;
    const { fraction, active } = progressState({ scrollY, maxScroll, viewport: innerHeight, tops });
    fill.style.transform = `scaleY(${fraction})`;
    dots.forEach((d, i) => {
      d.toggleAttribute("data-passed", i <= active);
      d.toggleAttribute("data-active", i === active);
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", measure);
  addEventListener("load", measure);
  measure();
  return {
    destroy() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", measure);
      removeEventListener("load", measure);
      rail.remove();
    },
  };
}
