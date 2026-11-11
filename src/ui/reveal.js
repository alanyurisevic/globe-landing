// Text blocks and cards slide in from their own side of the screen as they
// enter, and slide back out when you scroll back up past them.

/** Which side an element enters from: −1 left, +1 right. Pure. */
export function revealSide({ isCard, index, chapterSide, desktop }) {
  if (isCard) return index % 2 === 0 ? -1 : 1; // cards alternate, odd ones from the left
  if (!desktop) return -1;
  return chapterSide === "left" ? 1 : -1; // text sits opposite the globe
}

export function setupReveals(gsap, { reducedMotion }) {
  if (reducedMotion) return;
  const desktop = matchMedia("(min-width: 992px)").matches;
  const items = [];
  document.querySelectorAll(".gj-chapter").forEach((chapter, ci) => {
    if (ci === 0) return; // the hero is already on screen
    const side = chapter.dataset.gjSide;
    const copy = chapter.querySelector(".gj-copy");
    if (copy) items.push([copy, revealSide({ isCard: false, chapterSide: side, desktop })]);
    chapter.querySelectorAll(".gj-card").forEach((card, i) => items.push([card, revealSide({ isCard: true, index: i, desktop })]));
  });
  for (const [el, dir] of items) {
    gsap.from(el, {
      x: dir * (desktop ? 140 : 48),
      opacity: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none reverse" },
    });
  }
}
