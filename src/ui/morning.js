// "It's morning now in …": the page's idea made literal. Each city card names
// its time zone (data-gj-tz); this reads the real local time in every city,
// shows it on the card, and the hero line lists the cities where it's
// morning right now. Plain text, updated each minute; nothing moves.

export const MORNING = { from: 5, to: 11 }; // 05:00 up to (not including) 11:00

/** Local hour, minute and "HH:MM" for a time zone at `date`. Pure. */
export function localTime(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour").value);
  const minute = Number(parts.find((p) => p.type === "minute").value);
  return { hour, minute, label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` };
}

export const isMorning = (hour) => hour >= MORNING.from && hour < MORNING.to;

/**
 * Pure: given cities [{ name, tz }] and a date, return the cities where it's
 * morning (earliest local time first, at most `max`), or, if none, the city
 * where morning comes next and how many hours away it is.
 */
export function mornings(cities, date, { max = 3 } = {}) {
  const timed = cities.map((c) => ({ ...c, ...localTime(date, c.tz) }));
  const now = timed.filter((c) => isMorning(c.hour)).sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
  if (now.length) return { now: now.slice(0, max), next: null };
  const wait = (c) => ((MORNING.from * 60 - (c.hour * 60 + c.minute)) + 1440) % 1440;
  const next = timed.reduce((best, c) => (wait(c) < wait(best) ? c : best), timed[0]);
  return { now: [], next: next ? { ...next, hours: Math.max(1, Math.round(wait(next) / 60)) } : null };
}

/** Pure: the sentence shown in the hero for a mornings() result. */
export function morningLine({ now, next }) {
  if (now.length) return "Morning now in";
  if (next) return `Morning reaches ${next.name} in about ${next.hours} hour${next.hours === 1 ? "" : "s"}`;
  return "";
}

export function setupMorning(root, readout) {
  const cards = [...(root?.querySelectorAll("[data-gj-city][data-gj-tz]") ?? [])];
  if (!cards.length) return () => {};
  // A city whose time zone the browser doesn't know is left out, never thrown on.
  const cities = cards.map((el) => ({ el, name: el.dataset.gjCityName, tz: el.dataset.gjTz })).filter((c) => {
    try { localTime(new Date(), c.tz); return true; } catch { console.warn(`[globe-journey] unknown time zone "${c.tz}" on ${c.name}`); return false; }
  });
  if (!cities.length) return () => {};
  const render = () => {
    const date = new Date();
    for (const c of cities) {
      const out = c.el.querySelector("[data-gj-local-time]");
      if (!out) continue;
      const t = localTime(date, c.tz);
      out.textContent = `${t.label}${isMorning(t.hour) ? ", morning" : ""}`;
      out.toggleAttribute("data-gj-morning", isMorning(t.hour));
      out.setAttribute("datetime", t.label);
    }
    if (!readout) return;
    const result = mornings(cities, date);
    const lead = readout.querySelector(".gj-now__lead");
    const list = readout.querySelector(".gj-now__cities");
    if (lead) lead.textContent = morningLine(result);
    if (list) {
      list.replaceChildren(...result.now.map((c) => {
        const span = document.createElement("span");
        span.className = "gj-now__city";
        const b = document.createElement("b");
        b.textContent = c.label;
        span.append(`${c.name} `, b);
        return span;
      }));
    }
    readout.hidden = !lead?.textContent;
  };
  render();
  // Re-render on the next minute boundary, then every minute.
  let interval = 0;
  const timeout = setTimeout(() => { render(); interval = setInterval(render, 60_000); }, 60_000 - (Date.now() % 60_000) + 50);
  return () => { clearTimeout(timeout); clearInterval(interval); };
}
