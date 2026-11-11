// Page chrome that isn't part of the 3D engine: nav scrim and the demo form.

export function setupNav(nav) {
  if (!nav) return;
  const update = () => nav.toggleAttribute("data-scrolled", scrollY > 24);
  addEventListener("scroll", update, { passive: true });
  update();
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
