// Renders the no-WebGL fallback stills from the engine itself (the dawn hero,
// all HTML hidden) in headless Chrome over CDP, then encodes them to WebP.
// Usage: bun scripts/render-fallback.ts   (needs `bun run dev` running)
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = join(import.meta.dir, "..", "src", "ui", "assets");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function render(name: string, width: number, height: number, scale: number, mobile: boolean) {
  const port = 9340 + Math.floor(Math.random() * 50);
  const profile = mkdtempSync(join(tmpdir(), "gj-fb-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let url = "";
  for (let i = 0; i < 40 && !url; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); url = l.find((t: any) => t.type === "page")?.webSocketDebuggerUrl ?? ""; } catch {} if (!url) await sleep(250); }
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map<number, (v: any) => void>();
  ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && pending.has(d.id)) pending.get(d.id)!(d.result ?? d); };
  const send = (method: string, params: any = {}) => { const my = ++id; ws.send(JSON.stringify({ id: my, method, params })); return new Promise<any>((res) => pending.set(my, res)); };
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
  await send("Page.navigate", { url: "http://localhost:5173/?tier=high" });
  await sleep(5000);
  await send("Runtime.evaluate", { expression: `document.head.insertAdjacentHTML("beforeend", "<style>body > *:not(.gj-canvas){visibility:hidden!important}</style>")` });
  await sleep(800);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  const png = join(profile, "shot.png");
  writeFileSync(png, Buffer.from(shot.data, "base64"));
  const out = join(OUT, `fallback-hero-${name}.webp`);
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", png, "-c:v", "libwebp", "-quality", "80", out]);
  if (r.status !== 0) throw new Error(String(r.stderr));
  proc.kill();
  console.log(out);
}

await render("desktop", 1920, 1080, 1, false);
await render("mobile", 540, 960, 2, true);
process.exit(0);
