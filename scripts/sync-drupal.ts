// Copies the Drupal build and the textures into the aisandbox2 module
// (plan D-15). The module never edits these files; rebuild and re-sync instead.
// Usage: bun run build:drupal && bun scripts/sync-drupal.ts
import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const MODULE = process.env.GJ_MODULE ?? "//wsl.localhost/Ubuntu/home/ayurisevic/aisandbox2/web/modules/custom/globe_journey";
if (!existsSync(join(MODULE, "globe_journey.info.yml"))) throw new Error(`module not found at ${MODULE}`);

const copies: [string, string][] = [
  [join(ROOT, "dist", "drupal"), join(MODULE, "dist")],
  [join(ROOT, "public", "textures"), join(MODULE, "textures")],
];
for (const [from, to] of copies) {
  if (!existsSync(from)) throw new Error(`${from} missing: run bun run build:drupal first`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  console.log(`synced ${from} → ${to}`);
}
