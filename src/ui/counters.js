// Stat counters. The final value is always in the HTML (screen readers and
// no-JS see it). On first entry the visible copy counts up once; the
// animated copy is aria-hidden and never re-runs when scrolling back.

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
    return { s, anim, decimals, played: false };
  });

  return {
    play() {
      for (const it of items) {
        if (it.played || !it.anim) continue;
        it.played = true;
        if (reducedMotion) continue;
        const o = { v: 0 };
        it.anim.textContent = formatStat(0, it.decimals, it.s.suffix);
        gsap.to(o, {
          v: it.s.value, duration: 1.2, ease: "power1.out",
          onUpdate: () => { it.anim.textContent = formatStat(o.v, it.decimals, it.s.suffix); },
          onComplete: () => { it.anim.textContent = formatStat(it.s.value, it.decimals, it.s.suffix); },
        });
      }
    },
  };
}
