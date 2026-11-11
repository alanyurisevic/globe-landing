// D7: contrast of every text block against the RENDERED pixels behind it
// (3D scene, scrims, cards), at the middle of every chapter and tour stop.
// Hides the text, screenshots, and compares each block's text colour with the
// brightest 5% of the background pixels under it. Headless Chrome over CDP.
// Usage: bun scripts/contrast-sample.ts   (needs `bun run dev`)
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lum = (r: number, g: number, b: number) => {
  const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const TEXT = "h1, h2, h3, .gj-eyebrow, .gj-lede, .gj-card__place, .gj-card__text, .gj-steps li, .gj-stat dt, .gj-stat dd, .gj-field label, .gj-btn, .gj-nav__links a, .gj-logo";
const POINTS = ["[data-gj-chapter]:nth-of-type(1)", ...Array.from({ length: 8 }, (_, i) => `[data-gj-city]:nth-child(${i + 1})`), "#h-spread", "#h-impact", "#h-contact"];

async function run(width: number, height: number, mobile: boolean) {
  const port = 9800 + Math.floor(Math.random() * 100);
  const profile = mkdtempSync(join(tmpdir(), "gj-con-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let url = "";
  for (let i = 0; i < 40 && !url; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); url = l.find((t: any) => t.type === "page")?.webSocketDebuggerUrl ?? ""; } catch {} if (!url) await sleep(250); }
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map<number, (v: any) => void>();
  ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && pending.has(d.id)) pending.get(d.id)!(d.result ?? d); };
  const send = (method: string, params: any = {}) => { const my = ++id; ws.send(JSON.stringify({ id: my, method, params })); return new Promise<any>((res) => pending.set(my, res)); };
  const evaluate = async (e: string) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  // Reduced motion so slide-ins don't leave blocks mid-animation; the 3D scene still renders each chapter's held view.
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: "http://localhost:5173/" });
  await sleep(4500);

  let worst = Infinity; const fails: string[] = []; let checked = 0;
  for (const sel of POINTS) {
    const blocks = await evaluate(`(async () => {
      const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return [];
      const r0 = el.getBoundingClientRect(); scrollTo(0, r0.top + scrollY + r0.height / 2 - innerHeight / 2);
      await new Promise(r => setTimeout(r, 1800));
      const out = [];
      for (const t of document.querySelectorAll(${JSON.stringify(TEXT)})) {
        const r = t.getBoundingClientRect(); const cs = getComputedStyle(t);
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        if (t.closest('.gj-nav[data-hidden]')) continue;
        const m = cs.color.match(/\\d+(\\.\\d+)?/g).map(Number);
        out.push({ label: (t.className || t.tagName) + ': ' + t.textContent.trim().slice(0, 28), x: r.left, y: r.top, w: r.width, h: r.height, rgb: m.slice(0, 3), size: parseFloat(cs.fontSize), weight: +cs.fontWeight });
      }
      document.head.insertAdjacentHTML('beforeend', '<style id="gj-hide-text">*{color:transparent!important;text-shadow:none!important;caret-color:transparent!important}</style>');
      await new Promise(r => setTimeout(r, 150));
      return out;
    })()`);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    await evaluate(`document.getElementById('gj-hide-text')?.remove(); true`);
    const png = join(profile, "s.png");
    writeFileSync(png, Buffer.from(shot.data, "base64"));
    const raw = spawnSync("ffmpeg", ["-v", "error", "-i", png, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 64 * 1024 * 1024 }).stdout as Buffer;
    for (const b of blocks) {
      const L: number[] = [];
      for (let y = Math.max(0, Math.floor(b.y)); y < Math.min(height, b.y + b.h); y += 2)
        for (let x = Math.max(0, Math.floor(b.x)); x < Math.min(width, b.x + b.w); x += 2) {
          const i = (y * width + x) * 3; L.push(lum(raw[i], raw[i + 1], raw[i + 2]));
        }
      if (!L.length) continue;
      L.sort((a, c) => a - c);
      const bright = L[Math.floor(L.length * 0.95)];
      const c = ratio(lum(b.rgb[0], b.rgb[1], b.rgb[2]), bright);
      const large = b.size >= 24 || (b.size >= 18.66 && b.weight >= 700);
      const need = large ? 3 : 4.5;
      checked++;
      worst = Math.min(worst, c / need);
      if (c < need) fails.push(`${sel} → ${b.label} ${c.toFixed(2)}:1 (needs ${need})`);
    }
  }
  proc.kill();
  return { checked, worstMargin: worst, fails };
}

let failed = 0;
for (const [w, h, m] of [[1440, 900, false], [390, 844, true]] as const) {
  const r = await run(w, h, m);
  console.log(`${w}×${h}: ${r.checked} text blocks checked, worst margin ${r.worstMargin.toFixed(2)}× the requirement, ${r.fails.length} below`);
  r.fails.slice(0, 20).forEach((f) => console.log("  FAIL " + f));
  failed += r.fails.length;
}
process.exit(failed ? 1 : 0);
