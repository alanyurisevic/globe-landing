// Headless Chrome over CDP (no Playwright): screenshots at points of the journey.
// Usage: bun scripts/shots.ts <outDir> <width> <height> "label=<fraction 0..1 | CSS selector>" ...
// Needs `bun run dev` running. Use this when the interactive Chrome window is hidden or blocked.
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [outDir, w, h, ...points] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9334 + Math.floor(Math.random() * 60);
const BASE = process.env.GJ_URL ?? "http://localhost:5173/";
const profile = mkdtempSync(join(tmpdir(), "gj-cdp-"));
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, "--hide-scrollbars", "--enable-unsafe-swiftshader", "--ignore-certificate-errors", "about:blank"], { stdio: "ignore" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ws: WebSocket; let id = 0; const pending = new Map<number, (v: any) => void>();
async function connect() { for (let i = 0; i < 40; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find((t: any) => t.type === "page"); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(250); } throw new Error("no chrome"); }
const send = (method: string, params: any = {}) => { const my = ++id; ws.send(JSON.stringify({ id: my, method, params })); return new Promise<any>((res) => pending.set(my, res)); };
const evaluate = async (e: string) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
ws = new WebSocket(await connect());
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && pending.has(d.id)) pending.get(d.id)!(d.result ?? d); };
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 992 });
await send("Page.navigate", { url: BASE });
await sleep(4500);
for (const p of points) {
  const i = p.indexOf("="); const label = p.slice(0, i); const target = p.slice(i + 1);
  const info = await evaluate(`(async () => {
    const root = document.querySelector('[data-gj-root]');
    const travel = root.offsetHeight - innerHeight;
    const t = ${JSON.stringify(target)};
    if (/^[0-9.]+$/.test(t)) scrollTo(0, Number(t) * travel);
    else { const el = document.querySelector(t); const r = el.getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2); }
    await new Promise(r => setTimeout(r, 2600));
    const s = window.__gj?.stats?.() ?? {}; return { chapter: s.chapter, lat: s.lat, lon: s.lon, cam: s.camera, title: document.title };
  })()`);
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
  writeFileSync(join(outDir, `${label}.jpg`), Buffer.from(shot.data, "base64"));
  console.log(label, JSON.stringify(info));
}
proc.kill();
process.exit(0);
