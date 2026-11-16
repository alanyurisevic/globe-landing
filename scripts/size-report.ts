// Prints gzipped JS/CSS sizes from dist/ and checks the D6 JS budget.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const dist = join(import.meta.dir, "..", "dist", "assets");
let js = 0;
for (const f of readdirSync(dist)) {
  if (statSync(join(dist, f)).isDirectory()) continue; // e.g. assets/img (photos), not JS/CSS
  const buf = readFileSync(join(dist, f));
  const gz = gzipSync(buf).length;
  if (f.endsWith(".js")) js += gz;
  if (/\.(js|css)$/.test(f)) console.log(`${f.padEnd(40)} ${statSync(join(dist, f)).size.toLocaleString().padStart(10)} raw  ${gz.toLocaleString().padStart(9)} gz`);
}
const budget = 300_000;
console.log(`JS total ${js.toLocaleString()} bytes gz (budget ${budget.toLocaleString()}) ${js <= budget ? "OK" : "OVER"}`);
if (js > budget) process.exit(1);
