// Stat counters. The final value is always in the HTML (screen readers and
// no-JS see it). The visible copy is aria-hidden and counts up from zero
// every time the stats scroll into view, staggered left to right. Once they
// are fully off screen it resets to zero, out of sight, ready for next time.

/** Format a value the way it's written in the DOM (keeps decimals, adds separators). Pure. */
export function formatStat(value, decimals, suffix = "") {
  const n = Number(value);
  if (!Number.isFinite(n)) return `${value}${suffix}`;
  return `${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
}

export function decimalsOf(raw) {
  const s = String(raw);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
}

export function setupCounters(stats, gsap, { reducedMotion }) {
  const items = stats.map((s) => {
    const numberEl = s.el.querySelector("[data-gj-stat-number]");
    const raw = s.el.dataset.gjValue;
    const decimals = decimalsOf(raw);
    let anim = null;
    // Already set up by an earlier engine instance (e.g. after a context restore): reuse it.
    const existing = numberEl?.querySelector("[aria-hidden]");
    if (existing) anim = existing;
    else if (numberEl && Number.isFinite(s.value)) {
      // Keep the real value for assistive tech; show an aria-hidden copy that counts.
      const sr = document.createElement("span");
      sr.className = "gj-sr-only";
      sr.textContent = numberEl.textContent;
      anim = document.createElement("span");
      anim.setAttribute("aria-hidden", "true");
      anim.textContent = numberEl.textContent;
      numberEl.textContent = "";
      numberEl.append(sr, anim);
    }
    return { s, anim, decimals, tween: null };
  });

  const zero = (it) => {
    it.tween?.kill();
    it.anim.textContent = formatStat(0, it.decimals, it.s.suffix);
  };
  const count = (it, delay) => {
    zero(it);
    const o = { v: 0 };
    it.tween = gsap.to(o, {
      v: it.s.value, duration: 1.6, delay, ease: "power2.out",
      onUpdate: () => { it.anim.textContent = formatStat(o.v, it.decimals, it.s.suffix); },
      onComplete: () => { it.anim.textContent = formatStat(it.s.value, it.decimals, it.s.suffix); },
    });
  };

  const live = items.filter((it) => it.anim);
  const groups = [...new Set(live.map((it) => it.s.el.parentElement))];
  let io = null;
  if (!reducedMotion && live.length && "IntersectionObserver" in window) {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const group = live.filter((it) => it.s.el.parentElement === e.target);
        if (e.isIntersecting && e.intersectionRatio >= 0.35) group.forEach((it, k) => count(it, k * 0.12));
        else if (!e.isIntersecting) group.forEach(zero);
      }
    }, { threshold: [0, 0.35] });
    groups.forEach((g) => io.observe(g));
  }

  return {
    destroy() {
      io?.disconnect();
      for (const it of live) {
        it.tween?.kill();
        it.anim.textContent = formatStat(it.s.value, it.decimals, it.s.suffix);
      }
    },
  };
}
