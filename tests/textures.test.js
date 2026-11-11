import { expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { OUTPUTS } from "../scripts/fetch-textures.ts";

const dir = join(import.meta.dir, "..", "public", "textures");

for (const [name, , , , , budget] of OUTPUTS) {
  test(`${name} exists and is within its ${budget.toLocaleString()} byte budget`, () => {
    const f = join(dir, name);
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBeLessThanOrEqual(budget);
  });
}

test("tier totals are within budget (high ≤ 3.5 MB, low ≤ 1.2 MB)", () => {
  const sum = (re) => OUTPUTS.filter(([n]) => re.test(n)).reduce((s, [n]) => s + statSync(join(dir, n)).size, 0);
  const moon = statSync(join(dir, "moon.webp")).size;
  expect(sum(/-high\.webp$/) + moon).toBeLessThanOrEqual(3_500_000);
  expect(sum(/-low\.webp$/) + moon).toBeLessThanOrEqual(1_200_000);
});

test("GPU memory estimate for the low tier stays under 64 MB", () => {
  // width × height × 4 bytes × 1.33 for mipmaps
  const est = OUTPUTS.filter(([n]) => /-low\.webp$/.test(n) || n === "moon.webp")
    .reduce((s, [, , w]) => s + w * (w / 2) * 4 * 1.33, 0);
  expect(est).toBeLessThan(64 * 1024 * 1024);
});
