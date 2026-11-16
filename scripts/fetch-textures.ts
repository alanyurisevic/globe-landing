// Downloads the NASA source images once into .cache/src and builds the WebP tiers
// in public/textures. Re-running skips downloads that already exist.
// Usage: bun scripts/fetch-textures.ts
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const SRC = join(ROOT, ".cache", "src");
const OUT = join(ROOT, "public", "textures");
const A = "https://assets.science.nasa.gov/content/dam/science/esd/eo/images";

export const SOURCES = {
  day: {
    url: `${A}/bmng/bmng-topography-bathymetry/june/world.topo.bathy.200406.3x5400x2700.jpg`,
    page: "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/",
    credit: "NASA Earth Observatory, Blue Marble: Next Generation (June 2004, topography and bathymetry), Reto Stöckli",
  },
  night: {
    url: `${A}/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg`,
    page: "https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/",
    credit: "NASA Earth Observatory, Black Marble 2016 (grayscale), Joshua Stevens / Miguel Román",
  },
  bath: {
    url: `${A}/bmng/bathymetry/gebco_08_rev_bath_5400x2700.jpg`,
    page: "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/",
    credit: "NASA Earth Observatory, Blue Marble: Next Generation bathymetry (GEBCO_08), used only to derive a land/water mask",
  },
  moon: {
    url: "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg",
    page: "https://svs.gsfc.nasa.gov/4720",
    credit: "NASA Scientific Visualization Studio, CGI Moon Kit (LRO colour), Ernie Wright",
  },
} as const;

// name, source, width, ffmpeg filter (after scale), webp quality, budget in bytes
export const OUTPUTS: [string, keyof typeof SOURCES, number, string, number, number][] = [
  ["earth-day-high.webp", "day", 4096, "", 80, 1_400_000],
  ["earth-day-low.webp", "day", 2048, "", 78, 450_000],
  ["earth-night-high.webp", "night", 4096, "format=gray", 75, 900_000],
  ["earth-night-low.webp", "night", 2048, "format=gray", 72, 300_000],
  // Bathymetry has land at pure white. Water → white, land → black, then a soft edge.
  ["earth-water-high.webp", "bath", 2048, "format=gray,lut=y='if(gte(val,250),0,255)',gblur=sigma=1.2", 70, 150_000],
  ["earth-water-low.webp", "bath", 1024, "format=gray,lut=y='if(gte(val,250),0,255)',gblur=sigma=0.8", 70, 50_000],
  ["moon.webp", "moon", 1024, "", 78, 150_000],
];

async function run(cmd: string[]) {
  const p = Bun.spawn(cmd, { stdout: "ignore", stderr: "pipe" });
  const code = await p.exited;
  if (code !== 0) throw new Error(`${cmd[0]} failed: ${await new Response(p.stderr).text()}`);
}

if (import.meta.main) {
  mkdirSync(SRC, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  for (const [key, s] of Object.entries(SOURCES)) {
    const file = join(SRC, `${key}.jpg`);
    if (existsSync(file)) continue;
    console.log(`downloading ${key}`);
    const r = await fetch(s.url);
    if (!r.ok) throw new Error(`${s.url} → ${r.status}`);
    await Bun.write(file, r);
  }
  for (const [name, src, w, filter, q] of OUTPUTS) {
    const vf = [`scale=${w}:${w / 2}:flags=lanczos`, filter].filter(Boolean).join(",");
    await run(["ffmpeg", "-v", "error", "-y", "-i", join(SRC, `${src}.jpg`), "-vf", vf, "-c:v", "libwebp", "-quality", String(q), "-compression_level", "6", join(OUT, name)]);
    console.log(`${name.padEnd(24)} ${statSync(join(OUT, name)).size.toLocaleString()} bytes`);
  }
  const date = new Date().toISOString().slice(0, 10);
  const rows = Object.entries(SOURCES).map(([k, s]) => `| ${k} | ${s.credit} | ${s.url} | ${s.page} | ${date} |`).join("\n");
  const outs = OUTPUTS.map(([n, src, w, f, q]) => `| ${n} | ${src} | ${w}×${w / 2} | ${f || "—"} | q${q} |`).join("\n");
  writeFileSync(join(ROOT, "CREDITS.md"), `# Credits

## Imagery (public domain, NASA)

NASA imagery is used as imagery only, with no NASA logo and no implied endorsement.

| Key | Credit | File | Source page | Accessed |
|---|---|---|---|---|
${rows}

## Derived files (built by \`scripts/fetch-textures.ts\` with ffmpeg)

| File | From | Size | Filter | WebP quality |
|---|---|---|---|---|
${outs}

Clouds are generated procedurally in the shader (no cloud texture).

## City photographs (Wikimedia Commons, stand-ins)

Stand-ins until the client supplies its own photographs of each city team at work. Files in \`public/assets/img/\`, fetched and resized by the taste skill (\`photos.mjs\`) on 2026-11-16.

| City | Author | Licence | Source |
|---|---|---|---|
| Mexico City | Juan Carlos Fonseca Mata | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Metro_de_la_Ciudad_de_M%C3%A9xico_23_07.jpg |
| Toronto | Transportfan70 | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:TTC_streetcar_Lake_Shore_Blvd.jpg |
| New York | Fixomatic | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Snow_on_a_stoop.JPG |
| London | Au Morandarte | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:London_Underground_C_Stock_5516_on_District_Line,_Ealing_Common_(13953435968).jpg |
| Lagos | Yellowcrunchy | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Balogun_Market,_Lagos_Island.jpg |
| Nairobi | Victor Njue | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Nairobi_Kenya_Transport_Bicycle_Matatu_Rainy_day.jpg |
| Dubai | Phil6007 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Abras_in_Dubai_Creek!.jpg |
| Mumbai | Everhard van Eimeren | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Mumbai_Suburban_Railway_passengers_hanging_off_doors_Mumbai_India_17Aug2006.jpg |

## Open-source dependencies

| Package | Licence |
|---|---|
| three | MIT |
| gsap | GSAP Standard 'no charge' license (https://gsap.com/standard-license), free incl. commercial use |
| vite | MIT |
| @fontsource/newsreader | SIL OFL 1.1 (font) / MIT (package) |
| @fontsource/hanken-grotesk | SIL OFL 1.1 (font) / MIT (package) |
`);
  console.log("CREDITS.md written");
}
