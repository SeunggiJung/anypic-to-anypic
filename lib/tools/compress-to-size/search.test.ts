import { describe, expect, it } from "vitest";
import { compressToTarget, fitLongEdge, kbToBytes, nextScale, scaleDims } from "./search";

/** 가짜 인코더: 용량 = 픽셀 수 × 품질 × k. 품질·크기에 단조 증가한다. */
function fakeEncoder(k: number) {
  const calls: Array<{ width: number; height: number; quality: number }> = [];
  const encode = async (width: number, height: number, quality: number) => {
    calls.push({ width, height, quality });
    return { size: Math.round(width * height * quality * k) };
  };
  return { encode, calls };
}

describe("fitLongEdge", () => {
  it("keeps size when no limit or already small", () => {
    expect(fitLongEdge(4000, 3000)).toEqual({ width: 4000, height: 3000 });
    expect(fitLongEdge(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
  it("scales the long edge down, keeping aspect", () => {
    expect(fitLongEdge(4000, 3000, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitLongEdge(3000, 4000, 2000)).toEqual({ width: 1500, height: 2000 });
  });
});

describe("scaleDims / nextScale", () => {
  it("never returns zero", () => {
    expect(scaleDims(3, 1, 0.1)).toEqual({ width: 1, height: 1 });
  });
  it("uses 0.85 when only slightly over, sqrt estimate when far over, but not below 0.5", () => {
    expect(nextScale(110, 100)).toBe(0.85);
    expect(nextScale(200, 100)).toBeCloseTo(Math.sqrt(0.5));
    expect(nextScale(10_000, 100)).toBe(0.5);
  });
});

describe("kbToBytes", () => {
  it("treats 1KB as 1000 bytes", () => {
    expect(kbToBytes(200)).toBe(200_000);
  });
});

describe("compressToTarget", () => {
  it("returns max quality at full size when it already fits", async () => {
    const { encode, calls } = fakeEncoder(0.1);
    const r = await compressToTarget(100, 100, encode, { targetBytes: 10_000 });
    expect(r.met).toBe(true);
    expect(r.quality).toBe(0.92);
    expect(r.downscaled).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it("binary-searches quality when target lies between min and max quality", async () => {
    const { encode } = fakeEncoder(1);
    // 1000×1000 → q 0.4 = 400,000 / q 0.92 = 920,000. 목표 600,000 → 품질 0.6 근처
    const r = await compressToTarget(1000, 1000, encode, { targetBytes: 600_000 });
    expect(r.met).toBe(true);
    expect(r.width).toBe(1000);
    expect(r.output.size).toBeLessThanOrEqual(600_000);
    expect(r.quality).toBeGreaterThan(0.55);
    expect(r.quality).toBeLessThanOrEqual(0.6);
    // 최고 품질 1번 + 최저 품질 1번 + 이분 탐색 최대 7번
    expect(r.attempts).toBeLessThanOrEqual(9);
  });

  it("downscales when even the minimum quality is too big", async () => {
    const { encode } = fakeEncoder(1);
    // 최저 품질 0.4에서 4000×3000 = 4,800,000 → 목표 200,000에 맞추려면 크기를 줄여야 한다
    const r = await compressToTarget(4000, 3000, encode, { targetBytes: 200_000 });
    expect(r.met).toBe(true);
    expect(r.downscaled).toBe(true);
    expect(r.output.size).toBeLessThanOrEqual(200_000);
    expect(r.width / r.height).toBeCloseTo(4 / 3, 2);
    expect(r.width).toBeLessThan(4000);
  });

  it("each output stays within target and quality within bounds", async () => {
    for (const target of [50_000, 123_456, 999_999]) {
      const { encode } = fakeEncoder(0.7);
      const r = await compressToTarget(3024, 4032, encode, { targetBytes: target });
      expect(r.met).toBe(true);
      expect(r.output.size).toBeLessThanOrEqual(target);
      expect(r.quality).toBeGreaterThanOrEqual(0.4);
      expect(r.quality).toBeLessThanOrEqual(0.92);
    }
  });

  it("gives up with met=false when the target is impossible", async () => {
    // 크기와 상관없이 최소 5,000바이트가 나오는 인코더 (헤더·메타데이터 같은 고정 비용)
    const encode = async (w: number, h: number, q: number) => ({ size: 5_000 + Math.round(w * h * q) });
    const r = await compressToTarget(2000, 2000, encode, { targetBytes: 1_000 });
    expect(r.met).toBe(false);
    expect(Math.max(r.width, r.height)).toBeLessThanOrEqual(16);
    expect(r.attempts).toBeLessThan(60);
  });

  it("works with a single-point quality range", async () => {
    const { encode } = fakeEncoder(1);
    const r = await compressToTarget(1000, 1000, encode, { targetBytes: 100_000, minQuality: 0.5, maxQuality: 0.5 });
    expect(r.met).toBe(true);
    expect(r.quality).toBe(0.5);
    expect(r.output.size).toBeLessThanOrEqual(100_000);
  });

  it("rejects invalid options", async () => {
    const { encode } = fakeEncoder(1);
    await expect(compressToTarget(10, 10, encode, { targetBytes: 0 })).rejects.toThrow(RangeError);
    await expect(compressToTarget(10, 10, encode, { targetBytes: 10, minQuality: 0.9, maxQuality: 0.5 })).rejects.toThrow(RangeError);
  });
});
