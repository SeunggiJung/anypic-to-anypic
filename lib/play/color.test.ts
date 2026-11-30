import { describe, expect, it } from "vitest";
import { deltaE2000, deltaE2000Lab, hexToRgb, hslToRgb, oklabToRgb, oklchToRgb, rgbToHex, rgbToHsl, rgbToOklab } from "./color";
import { mulberry32 } from "./daily";

describe("색 변환", () => {
  it("HEX ↔ RGB (대문자로 정규화)", () => {
    expect(rgbToHex(hexToRgb("#3a7bd5"))).toBe("#3A7BD5");
    expect(hexToRgb("3A7BD5")).toEqual({ r: 0x3a, g: 0x7b, b: 0xd5 });
  });

  it("HSL → RGB", () => {
    expect(rgbToHex(hslToRgb(0, 100, 50))).toBe("#FF0000");
    expect(rgbToHex(hslToRgb(120, 100, 25))).toBe("#008000");
    expect(rgbToHex(hslToRgb(0, 0, 100))).toBe("#FFFFFF");
  });

  it("RGB → HSL → RGB 왕복", () => {
    const c = { r: 58, g: 123, b: 213 };
    const h = rgbToHsl(c);
    const back = hslToRgb(h.h, h.s, h.l);
    for (const k of ["r", "g", "b"] as const) expect(Math.abs(back[k] - c[k])).toBeLessThanOrEqual(1);
  });

  it("OKLab 왕복은 채널당 1 이내", () => {
    const rand = mulberry32(42);
    for (let i = 0; i < 50; i++) {
      const c = { r: Math.floor(rand() * 256), g: Math.floor(rand() * 256), b: Math.floor(rand() * 256) };
      const back = oklabToRgb(rgbToOklab(c));
      for (const k of ["r", "g", "b"] as const) expect(Math.abs(back[k] - c[k])).toBeLessThanOrEqual(1);
    }
  });

  it("OKLCH → RGB는 0~255로 잘린다", () => {
    const c = oklchToRgb(0.7, 0.4, 150);
    for (const k of ["r", "g", "b"] as const) expect(c[k] >= 0 && c[k] <= 255).toBe(true);
  });
});

describe("CIEDE2000 (Sharma, Wu, Dalal 2005 시험 자료)", () => {
  it("1번 쌍", () => expect(deltaE2000Lab({ L: 50, a: 2.6772, b: -79.7751 }, { L: 50, a: 0, b: -82.7485 })).toBeCloseTo(2.0425, 3));
  it("7번 쌍", () => expect(deltaE2000Lab({ L: 50, a: 0, b: 0 }, { L: 50, a: -1, b: 2 })).toBeCloseTo(2.3669, 3));
  it("17번 쌍", () => expect(deltaE2000Lab({ L: 50, a: 2.5, b: 0 }, { L: 73, a: 25, b: -18 })).toBeCloseTo(27.1492, 3));
  it("같은 RGB는 0, 흑백은 100 근처", () => {
    expect(deltaE2000({ r: 10, g: 20, b: 30 }, { r: 10, g: 20, b: 30 })).toBe(0);
    expect(deltaE2000({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(100, 0);
  });
});
