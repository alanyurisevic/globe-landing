// Page chrome that isn't part of the 3D engine: nav behaviour and the demo form.

/**
 * Decide the nav state from the scroll movement. Pure, so it's unit-tested.
 * Hides when scrolling down past `offset`, shows again on any real scroll up,
 * and ignores jitter smaller than `threshold` px.
 */
export function navState(prev, y, lastY, { offset = 80, threshold = 6 } = {}) {
  if (y <= offset) return "shown";
  const dy = y - lastY;
  if (dy > threshold) return "hidden";
  if (dy < -threshold) return "shown";
  return prev;
}

/**
 * offset: scroll position (px) up to which the nav always shows. A number, or a
 * function read on each scroll (an embedded nav sticks only after the site's
 * own header has scrolled away).
 */
export function setupNav(nav, { offset = 80 } = {}) {
  if (!nav) return;
  const limit = typeof offset === "function" ? offset : () => offset;
  let state = "shown";
  let lastY = scrollY;
  let focused = false;
  const apply = () => {
    nav.toggleAttribute("data-scrolled", scrollY > 24);
    nav.toggleAttribute("data-hidden", state === "hidden" && !focused);
  };
  addEventListener("scroll", () => {
    const y = scrollY;
    const next = navState(state, y, lastY, { offset: limit() });
    // Move the reference point only once a movement counts, so slow scrolls still register.
    if (next !== state || Math.abs(y - lastY) > 6) lastY = y;
    state = next;
    apply();
  }, { passive: true });
  // Keyboard users tabbing into the nav always get it back.
  nav.addEventListener("focusin", () => { focused = true; apply(); });
  nav.addEventListener("focusout", () => { focused = false; apply(); });
  apply();
}

/** Standalone demo form: validates, shows states, sends nothing. */
export function setupForm(form) {
  if (!form) return;
  const note = form.querySelector(".gj-form__note");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let first = null;
    for (const input of form.querySelectorAll("[required]")) {
      const field = input.closest(".gj-field");
      const err = field.querySelector(".gj-field__error");
      const ok = input.type === "email" ? /\S+@\S+\.\S+/.test(input.value) : input.value.trim() !== "";
      field.toggleAttribute("data-invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      err.hidden = ok;
      if (!ok && !first) first = input;
    }
    if (first) { first.focus(); note.textContent = ""; return; }
    note.textContent = "Thanks. This is a demo page, so nothing was sent.";
  });
}
