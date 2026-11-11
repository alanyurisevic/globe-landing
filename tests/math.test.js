import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { latLonToVector3, rotationToFace, terminatorBlend, cityLightAmount, seededRandom, frameStats, sunOnLimb, sunSeenAngle } from "../src/engine/math.js";
import { pickTier, shouldDrop } from "../src/engine/tiers.js";
import { resolvePreset, PRESETS } from "../src/engine/presets.js";

describe("latLonToVector3", () => {
  test("matches three.js SphereGeometry UV mapping for an equirectangular texture", () => {
    const geo = new THREE.SphereGeometry(1, 72, 36);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    let worst = 0;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (v <= 0.001 || v >= 0.999) continue; // poles: longitude is undefined
      const lon = u * 360 - 180;
      const lat = v * 180 - 90;
      const [x, y, z] = latLonToVector3(lat, lon);
      worst = Math.max(worst, Math.hypot(x - pos.getX(i), y - pos.getY(i), z - pos.getZ(i)));
    }
    expect(worst).toBeLessThan(1e-5);
  });
});

describe("rotationToFace", () => {
  for (const [name, lat, lon] of [["London", 51.5, -0.13], ["Nairobi", -1.29, 36.8], ["São Paulo", -23.5, -46.6], ["Tokyo", 35.7, 139.7]]) {
    test(`turns ${name} to face the camera (+Z)`, () => {
      const r = rotationToFace(lat, lon);
      const v = new THREE.Vector3(...latLonToVector3(lat, lon)).applyEuler(new THREE.Euler(r.x, r.y, 0, "XYZ"));
      expect(v.z).toBeGreaterThan(0.9999);
    });
  }
});

describe("terminator", () => {
  test("full day facing the sun, full night facing away", () => {
    expect(terminatorBlend(1)).toBe(1);
    expect(terminatorBlend(-1)).toBe(0);
    expect(terminatorBlend(0)).toBeCloseTo(0.5, 5);
  });
  test("blend spans about 8 degrees", () => {
    const deg = (d) => Math.sin((d * Math.PI) / 180);
    expect(terminatorBlend(deg(4.1))).toBe(1);
    expect(terminatorBlend(deg(-4.1))).toBe(0);
  });
  test("city lights only on the night side", () => {
    expect(cityLightAmount(0.5)).toBe(0);
    expect(cityLightAmount(-0.5)).toBe(1);
    expect(cityLightAmount(0.2)).toBe(0);
  });
});

describe("sunOnLimb", () => {
  for (const d of [3.1, 6.6, 12]) {
    test(`camera at ${d}: sun appears just outside the limb, as a unit vector`, () => {
      const dir = sunOnLimb(d, 138, 1.05);
      expect(Math.hypot(...dir)).toBeCloseTo(1, 9);
      expect(sunSeenAngle(dir, d) / Math.asin(1 / d)).toBeCloseTo(1.05, 4);
      expect(Math.atan2(dir[1], dir[0]) * 180 / Math.PI).toBeCloseTo(138, 6);
    });
  }
});

describe("seededRandom", () => {
  test("same seed gives the same sequence; different seeds differ", () => {
    const a = seededRandom(7), b = seededRandom(7), c = seededRandom(8);
    const sa = Array.from({ length: 50 }, a), sb = Array.from({ length: 50 }, b), sc = Array.from({ length: 50 }, c);
    expect(sa).toEqual(sb);
    expect(sa).not.toEqual(sc);
    expect(sa.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe("tiers", () => {
  test("phones and small screens start on low", () => {
    expect(pickTier({ width: 390, cores: 8 }).name).toBe("low");
    expect(pickTier({ width: 991, cores: 12 }).name).toBe("low");
  });
  test("big screens with enough cores get high", () => {
    expect(pickTier({ width: 1440, cores: 8 }).name).toBe("high");
    expect(pickTier({ width: 1440, cores: 4 }).name).toBe("low");
  });
  test("override wins", () => expect(pickTier({ width: 390, override: "high" }).name).toBe("high"));
  test("probe drops high only when under 45 fps", () => {
    expect(shouldDrop(pickTier({ width: 1440, cores: 8 }), 25)).toBe(true);
    expect(shouldDrop(pickTier({ width: 1440, cores: 8 }), 16.7)).toBe(false);
    expect(shouldDrop(pickTier({ width: 390 }), 40)).toBe(false);
  });
});

describe("presets", () => {
  test("unknown preset falls back to orbit and warns", () => {
    const warnings = [];
    expect(resolvePreset("nope", (w) => warnings.push(w))).toBe(PRESETS.orbit);
    expect(warnings.length).toBe(1);
  });
  test("fixed sun directions are unit vectors", () => {
    for (const p of Object.values(PRESETS)) if (Array.isArray(p.sun)) expect(Math.hypot(...p.sun)).toBeCloseTo(1, 6);
  });
});

test("frameStats median and p95", () => {
  const s = Array.from({ length: 100 }, (_, i) => i + 1);
  const { median, p95 } = frameStats(s);
  expect(median).toBe(50);
  expect(p95).toBe(95);
});

import { renderDpr, TIERS } from "../src/engine/tiers.js";
describe("renderDpr", () => {
  test("never exceeds the tier's pixel budget or DPR cap", () => {
    for (const [w, h, d] of [[2560, 1215, 1.5], [3840, 2160, 2], [1920, 1080, 1], [390, 844, 3]]) {
      for (const tier of Object.values(TIERS)) {
        const dpr = renderDpr(tier, w, h, d);
        expect(dpr).toBeLessThanOrEqual(tier.dprCap);
        expect(dpr).toBeLessThanOrEqual(d);
        // The 0.5 DPR floor wins on very large screens.
        expect(w * h * dpr * dpr).toBeLessThanOrEqual(Math.max(tier.maxPixels, w * h * 0.25) * 1.0001);
      }
    }
  });
  test("a 1920×1080 screen at 1× keeps full resolution on high", () => {
    expect(renderDpr(TIERS.high, 1920, 1080, 1)).toBe(1);
  });
});
