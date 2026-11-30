import { describe, expect, it } from "vitest";
import { deltaE2000, hslToRgb, rgbToOklab } from "./color";
import { MAX_TRIES, colorMixEmoji, colorMixScore, colorMixTarget } from "./colorMix";
import { mulberry32 } from "./daily";
import { TILES, gradientEnds, gradientTiles, isSolved, minSwaps, shuffleMiddle } from "./gradientSort";
import { MAX_GUESSES, hexShareRow, hexTarget, judgeHex, parseHexGuess } from "./hexGuess";

describe("색 섞기", () => {
  it("점수 = 100 − 2×ΔE00 (0~100)", () => {
    expect(colorMixScore(0)).toBe(100);
    expect(colorMixScore(5)).toBe(90);
    expect(colorMixScore(12.3)).toBe(75);
    expect(colorMixScore(60)).toBe(0);
    expect(MAX_TRIES).toBe(3);
  });
  it("이모지: 90 이상 🟩, 70 이상 🟨, 나머지 🟥", () => {
    expect(colorMixEmoji(90)).toBe("🟩");
    expect(colorMixEmoji(89)).toBe("🟨");
    expect(colorMixEmoji(70)).toBe("🟨");
    expect(colorMixEmoji(69)).toBe("🟥");
  });
  it("목표 색: 채도 25~90, 밝기 25~75, 정수", () => {
    for (let i = 0; i < 200; i++) {
      const t = colorMixTarget(mulberry32(i));
      expect(t.s >= 25 && t.s <= 90 && t.l >= 25 && t.l <= 75 && t.h >= 0 && t.h < 360).toBe(true);
      expect(Number.isInteger(t.h) && Number.isInteger(t.s) && Number.isInteger(t.l)).toBe(true);
    }
  });
});

describe("HEX 맞히기", () => {
  it("입력 정리: 공백·#·소문자 허용, 6자리 HEX만", () => {
    expect(parseHexGuess(" #3a7bd5 ")).toBe("3A7BD5");
    expect(parseHexGuess("3A7BD5")).toBe("3A7BD5");
    expect(parseHexGuess("3a7")).toBeNull();
    expect(parseHexGuess("3a7bdz")).toBeNull();
    expect(parseHexGuess("3a7bd55")).toBeNull();
    expect(MAX_GUESSES).toBe(6);
  });
  it("자리별 판정: 맞음 / 2 이내 가까움 / 멀음, 방향은 정답 쪽", () => {
    expect(judgeHex("3A7BD5", "3A7BD5").every((d) => d.status === "exact" && d.dir === null)).toBe(true);
    expect(judgeHex("000000", "2F0A00")).toEqual([
      { status: "near", dir: "up" },
      { status: "far", dir: "up" },
      { status: "exact", dir: null },
      { status: "far", dir: "up" },
      { status: "exact", dir: null },
      { status: "exact", dir: null },
    ]);
    expect(judgeHex("F00000", "D00000")[0]).toEqual({ status: "near", dir: "down" });
  });
  it("공유 줄", () => expect(hexShareRow(judgeHex("000000", "2F0A00"))).toBe("🟨⬜🟩⬜🟩🟩"));
  it("정답은 같은 시드면 같다", () => {
    expect(hexTarget(mulberry32(9))).toBe(hexTarget(mulberry32(9)));
    expect(hexTarget(mulberry32(9))).toMatch(/^[0-9A-F]{6}$/);
  });
});

describe("그라데이션 정렬", () => {
  it("끝 색: 밝기 차 ≥ 0.25, 이웃 칸 ΔE00 ≥ 3, 12칸", () => {
    expect(TILES).toBe(12);
    for (let i = 0; i < 30; i++) {
      const [a, b] = gradientEnds(mulberry32(i));
      expect(Math.abs(rgbToOklab(a).L - rgbToOklab(b).L)).toBeGreaterThanOrEqual(0.25 - 1e-3);
      const tiles = gradientTiles(a, b);
      expect(tiles.length).toBe(12);
      for (let k = 1; k < tiles.length; k++) expect(deltaE2000(tiles[k - 1], tiles[k])).toBeGreaterThanOrEqual(3);
    }
  });
  it("섞기: 양 끝 고정, 가운데 제자리 2개 이하, 시드마다 같음", () => {
    for (let i = 0; i < 100; i++) {
      const o = shuffleMiddle(mulberry32(i));
      expect(o[0]).toBe(0);
      expect(o[11]).toBe(11);
      expect([...o].sort((x, y) => x - y)).toEqual([...Array(12).keys()]);
      expect(o.slice(1, 11).filter((v, k) => v === k + 1).length).toBeLessThanOrEqual(2);
      expect(shuffleMiddle(mulberry32(i))).toEqual(o);
    }
  });
  it("완성 판정과 최소 교환 수", () => {
    const id = [...Array(12).keys()];
    expect(isSolved(id)).toBe(true);
    const one = [0, 2, 1, ...id.slice(3)];
    expect(isSolved(one)).toBe(false);
    expect(minSwaps(one)).toBe(1);
    expect(minSwaps([0, 2, 3, 1, ...id.slice(4)])).toBe(2);
  });
  it("hsl 헬퍼가 그라데이션 테스트와 같은 색 공간을 쓴다", () => expect(hslToRgb(0, 0, 0)).toEqual({ r: 0, g: 0, b: 0 }));
});
