import { describe, expect, it } from "vitest";
import {
  detectPixelSize,
  downscaleBlocks,
  extractPalette,
  largestFactorToFit,
  maxSafeFactor,
  scaleNearest,
  toHex,
  type RGBAImage,
} from "./pixel";

/** 결정적인 의사 난수로 w×h 이미지를 만든다 (색 수를 제한해 run이 생기게) */
function makeImage(w: number, h: number, seed = 1, colors = 5): RGBAImage {
  const data = new Uint8ClampedArray(w * h * 4);
  let s = seed;
  for (let p = 0; p < w * h; p++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const c = s % colors;
    data.set(c === 0 ? [0, 0, 0, 0] : [c * 40, 255 - c * 30, c * 17, 255], p * 4);
  }
  return { width: w, height: h, data };
}

function px(img: RGBAImage, x: number, y: number) {
  const i = (y * img.width + x) * 4;
  return Array.from(img.data.subarray(i, i + 4));
}

describe("scaleNearest", () => {
  it("모든 출력 픽셀이 floor(x/f), floor(y/f) 원본 픽셀과 정확히 같다", () => {
    const src = makeImage(7, 5, 3);
    for (const f of [2, 3, 4, 7, 16]) {
      const out = scaleNearest(src, f);
      expect(out.width).toBe(7 * f);
      expect(out.height).toBe(5 * f);
      for (let y = 0; y < out.height; y++) {
        for (let x = 0; x < out.width; x++) {
          expect(px(out, x, y)).toEqual(px(src, Math.floor(x / f), Math.floor(y / f)));
        }
      }
    }
  });

  it("반투명 픽셀 값도 그대로 유지한다", () => {
    const src: RGBAImage = { width: 1, height: 1, data: new Uint8ClampedArray([10, 20, 30, 77]) };
    const out = scaleNearest(src, 3);
    for (let i = 0; i < 9; i++) expect(Array.from(out.data.subarray(i * 4, i * 4 + 4))).toEqual([10, 20, 30, 77]);
  });

  it("정수가 아닌 배율은 거부한다", () => {
    expect(() => scaleNearest(makeImage(2, 2), 2.5)).toThrow();
    expect(() => scaleNearest(makeImage(2, 2), 0)).toThrow();
  });

  it("factor 1은 원본과 같다", () => {
    const src = makeImage(4, 3);
    expect(Array.from(scaleNearest(src, 1).data)).toEqual(Array.from(src.data));
  });
});

describe("detectPixelSize", () => {
  it("확대하지 않은 도트는 1", () => {
    expect(detectPixelSize(makeImage(16, 16, 9))).toBe(1);
  });

  it("n배 확대한 도트에서 n을 찾는다", () => {
    const src = makeImage(16, 12, 5);
    for (const f of [2, 3, 4, 5, 8]) expect(detectPixelSize(scaleNearest(src, f))).toBe(f);
  });

  it("되돌리면 원본과 같다", () => {
    const src = makeImage(10, 9, 11);
    const up = scaleNearest(src, 6);
    const n = detectPixelSize(up);
    expect(n).toBe(6);
    expect(Array.from(downscaleBlocks(up, n).data)).toEqual(Array.from(src.data));
  });

  it("투명 픽셀의 RGB 값이 달라도 같은 색으로 본다", () => {
    const src = makeImage(8, 8, 2);
    const up = scaleNearest(src, 4);
    // 투명 픽셀의 RGB를 흔든다
    for (let i = 0; i < up.data.length; i += 4) if (up.data[i + 3] === 0) up.data[i] = (i / 4) % 256;
    expect(detectPixelSize(up)).toBe(4);
  });

  it("한 픽셀만 어긋나도 확대본으로 보지 않는다 (GCD가 우연히 맞는 경우 검증)", () => {
    const up = scaleNearest(makeImage(8, 8, 4), 4);
    // 4×4 블록 하나 안에서 2×2만 다른 색으로 바꾸면 run은 여전히 2의 배수지만 4배 블록은 깨진다
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) up.data.set([1, 2, 3, 255], (y * up.width + x) * 4);
    expect(detectPixelSize(up)).toBe(2);
  });

  it("가로·세로 크기가 배율로 나누어떨어지지 않으면 그 배율이 아니다", () => {
    const up = scaleNearest(makeImage(5, 5, 7), 4); // 20×20
    // 오른쪽에 1px 열을 덧붙인 21×20 이미지
    const w = 21;
    const data = new Uint8ClampedArray(w * 20 * 4);
    for (let y = 0; y < 20; y++) {
      data.set(up.data.subarray(y * 80, y * 80 + 80), y * w * 4);
      data.set(up.data.subarray(y * 80 + 76, y * 80 + 80), (y * w + 20) * 4);
    }
    expect(detectPixelSize({ width: w, height: 20, data })).toBe(1);
  });
});

describe("largestFactorToFit / maxSafeFactor", () => {
  it("긴 변 기준으로 가장 큰 정수 배율", () => {
    expect(largestFactorToFit(32, 32, 256)).toBe(8);
    expect(largestFactorToFit(48, 32, 256)).toBe(5); // 256/48 = 5.33 → 5 (240px)
    expect(largestFactorToFit(300, 10, 256)).toBe(1);
  });

  it("결과가 너무 크면 배율을 낮춘다", () => {
    expect(maxSafeFactor(16, 16)).toBe(16);
    expect(maxSafeFactor(1024, 1024)).toBe(8);
    expect(maxSafeFactor(5000, 10)).toBe(3);
  });
});

describe("extractPalette", () => {
  it("색과 개수를 세고, 투명은 따로 센다", () => {
    const data = new Uint8ClampedArray([
      255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255,
      0, 0, 0, 0, 9, 9, 9, 0, 0, 0, 255, 128,
    ]);
    const p = extractPalette({ width: 3, height: 2, data });
    expect(p.transparent).toBe(2);
    expect(p.semiTransparent).toBe(1);
    expect(p.unique).toBe(3);
    expect(p.colors[0]).toEqual({ r: 255, g: 0, b: 0, a: 255, count: 2 });
    expect(toHex(p.colors[0])).toBe("#ff0000");
    expect(p.truncated).toBe(false);
  });

  it("cap보다 많으면 잘렸다고 알린다", () => {
    const n = 300;
    const data = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) data.set([i & 255, i >> 8, 0, 255], i * 4);
    const p = extractPalette({ width: n, height: 1, data }, 256);
    expect(p.unique).toBe(300);
    expect(p.colors).toHaveLength(256);
    expect(p.truncated).toBe(true);
  });
});
