// Step 7 checks in headless Chrome over CDP (no Playwright). Needs `bun run dev`.
// Usage: bun scripts/check-resilience.ts [outDir]
// Each check prints PASS/FAIL with the evidence; screenshots go to outDir.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.GJ_URL ?? "http://localhost:5173/";
const outDir = process.argv[2] ?? join(tmpdir(), "gj-resilience");
mkdirSync(outDir, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const report = (name: string, ok: boolean, evidence: unknown) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${JSON.stringify(evidence)}`);
};

async function browser(extraArgs: string[] = []) {
  const port = 9400 + Math.floor(Math.random() * 400);
  const profile = mkdtempSync(join(tmpdir(), "gj-res-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--ignore-certificate-errors", ...extraArgs, "about:blank"], { stdio: "ignore" });
  let url = "";
  for (let i = 0; i < 40 && !url; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); url = l.find((t: any) => t.type === "page")?.webSocketDebuggerUrl ?? ""; } catch {} if (!url) await sleep(250); }
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map<number, (v: any) => void>();
  const handlers: ((d: any) => void)[] = [];
  ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && pending.has(d.id)) pending.get(d.id)!(d.result ?? d); else handlers.forEach((h) => h(d)); };
  const send = (method: string, params: any = {}) => { const my = ++id; ws.send(JSON.stringify({ id: my, method, params })); return new Promise<any>((res) => pending.set(my, res)); };
  const evaluate = async (expression: string) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  const shot = async (name: string) => { const s = await send("Page.captureScreenshot", { format: "jpeg", quality: 75 }); writeFileSync(join(outDir, `${name}.jpg`), Buffer.from(s.data, "base64")); };
  const size = (width: number, height: number, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  const close = () => { ws.close(); proc.kill(); };
  return { send, evaluate, shot, size, close, on: (h: (d: any) => void) => handlers.push(h) };
}

const scrollToSel = (sel: string) => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); const r = el.getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2); return scrollY; })()`;

// 1. No WebGL → still image, all content readable.
{
  const b = await browser(["--disable-webgl", "--disable-3d-apis"]);
  await b.size(1440, 900);
  await b.send("Page.navigate", { url: BASE });
  await sleep(3000);
  const r = await b.evaluate(`({ cls: document.documentElement.className, reason: document.documentElement.dataset.gjFallback, fallbackShown: getComputedStyle(document.querySelector('.gj-fallback')).display, h1: document.querySelector('h1').innerText.length, cards: document.querySelectorAll('.gj-card').length })`);
  await b.shot("1-no-webgl");
  report("no WebGL shows the still image and all content", r.cls.includes("no-webgl") && r.fallbackShown === "block" && r.h1 > 10 && r.cards === 8, r);
  b.close();
}

// 2. Reduced motion → final stat values, no slide-in offsets, no travel.
{
  const b = await browser();
  await b.size(1440, 900);
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await b.send("Page.navigate", { url: BASE });
  await sleep(3500);
  await b.evaluate(scrollToSel("[data-gj-preset=night]"));
  await sleep(1500);
  const r = await b.evaluate(`({ stats: [...document.querySelectorAll('[data-gj-stat-number] [aria-hidden]')].map(e => e.textContent.trim()), srText: [...document.querySelectorAll('[data-gj-stat-number] .gj-sr-only')].map(e => e.textContent.trim()), cardTransform: getComputedStyle(document.querySelector('.gj-card')).transform, chapter: __gj.stats().chapter })`);
  await b.shot("2-reduced-motion");
  report("reduced motion: stats final, cards not offset", r.stats.join(",") === "38,64,2.4M,24h" && r.srText.join(",") === "38,64,2.4M,24h" && (r.cardTransform === "none" || r.cardTransform === "matrix(1, 0, 0, 1, 0, 0)"), r);
  b.close();
}

// 3–6 share one browser.
{
  const b = await browser();
  await b.size(1440, 900);
  await b.send("Page.navigate", { url: BASE + (BASE.includes("?") ? "&" : "?") + "debug" });
  await sleep(4000);

  // 3. Context loss and restore.
  await b.evaluate(`window.__ext = __gj.renderer.getContext().getExtension('WEBGL_lose_context'); __ext.loseContext(); true`);
  await sleep(800);
  const lost = await b.evaluate(`({ lostClass: document.documentElement.classList.contains('gj-context-lost'), fallback: getComputedStyle(document.querySelector('.gj-fallback')).display })`);
  await b.evaluate(`__ext.restoreContext(); true`);
  await sleep(2500);
  const restored = await b.evaluate(`({ lostClass: document.documentElement.classList.contains('gj-context-lost'), frames: __gj.stats().count, debugPanels: document.querySelectorAll('.gj-debug').length })`);
  await b.shot("3-after-restore");
  report("context loss shows the still; restore rebuilds the scene", lost.lostClass && lost.fallback === "block" && !restored.lostClass && restored.frames > 10 && restored.debugPanels === 1, { lost, restored });

  // 4. Reload mid-page lands on the right scene.
  await b.evaluate(scrollToSel("[data-gj-preset=night]"));
  await sleep(1500);
  await b.send("Page.reload", {});
  await sleep(4500);
  const reload = await b.evaluate(`({ y: Math.round(scrollY), chapter: __gj.stats().chapter, t: __gj.state().t.toFixed(3) })`);
  report("reload mid-page lands on the Impact scene", reload.chapter === "impact", reload);

  // 5. Resize to a phone layout keeps the scene and switches layout.
  await b.size(390, 844, true);
  await sleep(2500);
  const resized = await b.evaluate(`({ layout: __gj.stats().layout, chapter: __gj.stats().chapter, vw: innerWidth })`);
  await b.shot("5-resized-phone");
  report("resize to 390×844 switches to the phone layout", resized.layout === "mobile" && resized.vw === 390, resized);
  await b.size(1440, 900);
  await sleep(1500);

  // 6. Repeated restarts don't leak engine instances, panels or heap.
  const before = await b.evaluate(`({ heap: performance.memory?.usedJSHeapSize ?? 0 })`);
  for (let i = 0; i < 10; i++) { await b.evaluate(`__gjRestart(); true`); await sleep(300); }
  await b.send("HeapProfiler.collectGarbage", {});
  await sleep(1500);
  const after = await b.evaluate(`({ heap: performance.memory?.usedJSHeapSize ?? 0, debugPanels: document.querySelectorAll('.gj-debug').length, statSpans: document.querySelectorAll('[data-gj-stat-number] [aria-hidden]').length, frames: __gj.stats().count })`);
  const growthMB = (after.heap - before.heap) / 1048576;
  report("10 restarts: one debug panel, stats not re-wrapped, heap growth < 15 MB", after.debugPanels === 1 && after.statSpans === 4 && growthMB < 15 && after.frames > 0, { growthMB: growthMB.toFixed(1), ...after });
  b.close();
}

// 7. Earth texture fails → still image instead of a broken globe.
{
  const b = await browser();
  await b.size(1440, 900);
  await b.send("Fetch.enable", { patterns: [{ urlPattern: "*earth-day*" }] });
  b.on((d) => { if (d.method === "Fetch.requestPaused") b.send("Fetch.failRequest", { requestId: d.params.requestId, errorReason: "Failed" }); });
  await b.send("Page.navigate", { url: BASE });
  await sleep(4000);
  const r = await b.evaluate(`({ cls: document.documentElement.className, reason: document.documentElement.dataset.gjFallback, h1: !!document.querySelector('h1') })`);
  await b.shot("7-texture-failed");
  report("a failed Earth texture falls back to the still image", r.cls.includes("no-webgl") && r.reason === "texture", r);
  b.close();
}

// 8. Frame times over a full scroll (desktop, high tier). Headless Chrome on this machine, not a phone.
{
  const b = await browser();
  await b.size(1440, 900);
  await b.send("Page.navigate", { url: BASE });
  await sleep(4500);
  const r = await b.evaluate(`(async () => {
    const travel = document.documentElement.scrollHeight - innerHeight;
    const times = []; let last = performance.now(); let longTasks = 0;
    try { new PerformanceObserver((l) => { longTasks += l.getEntries().filter(e => e.duration > 100).length; }).observe({ type: 'longtask', buffered: false }); } catch {}
    await new Promise((res) => {
      const start = performance.now();
      const f = (now) => { times.push(now - last); last = now; const k = (now - start) / 12000; scrollTo(0, k * travel); if (k < 1) requestAnimationFrame(f); else res(); };
      requestAnimationFrame(f);
    });
    times.sort((a, b) => a - b);
    const at = (q) => times[Math.floor(q * (times.length - 1))];
    return { frames: times.length, median: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), longTasks, tier: __gj.tier(), buffer: __gj.renderer.domElement.width + 'x' + __gj.renderer.domElement.height };
  })()`);
  report("full scroll: median ≤ 17 ms, p95 ≤ 25 ms, no long tasks", r.median <= 17 && r.p95 <= 25 && r.longTasks === 0, r);
  b.close();
}

console.log(failures ? `${failures} check(s) failed` : "all checks passed");
console.log(`screenshots: ${outDir}`);
process.exit(failures ? 1 : 0);
