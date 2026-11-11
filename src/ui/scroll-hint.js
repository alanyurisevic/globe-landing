// "Scroll" hint at the bottom of the screen. Fades out as soon as the page
// scrolls, comes back after the visitor has stopped for a couple of seconds,
// and stays away once they reach the end of the page.

/** Pure: should the hint show? */
export function hintVisible({ idleMs, scrollY, maxScroll, delay = 2000, endMargin = 0.9 }) {
  if (maxScroll > 0 && scrollY >= maxScroll * endMargin) return false;
  return idleMs >= delay;
}

export function setupScrollHint(el, { delay = 2000 } = {}) {
  if (!el) return;
  let lastScroll = -Infinity; // never scrolled yet: show straight away
  let timer = 0;
  const update = () => {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    const show = hintVisible({ idleMs: performance.now() - lastScroll, scrollY, maxScroll, delay });
    el.toggleAttribute("data-visible", show);
  };
  addEventListener("scroll", () => {
    lastScroll = performance.now();
    update();
    clearTimeout(timer);
    timer = setTimeout(update, delay + 50);
  }, { passive: true });
  update();
}
