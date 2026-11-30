import { describe, expect, it } from "vitest";
import { PLAY_EPOCH, localDayKey, msUntilNextPuzzle, mulberry32, puzzleNumber, seedFor } from "./daily";

describe("오늘의 문제 번호", () => {
  it("기준일 2026-12-01 = 1번, 현지 날짜로 바뀐다", () => {
    expect(PLAY_EPOCH).toBe("2026-12-01");
    expect(puzzleNumber(new Date(2026, 11, 1, 0, 0))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 1, 23, 59))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 2, 0, 0))).toBe(2);
    expect(puzzleNumber(new Date(2027, 0, 1, 12, 0))).toBe(32);
  });

  it("기준일보다 이른 기기 날짜는 1번으로 맞춘다", () => {
    expect(puzzleNumber(new Date(2026, 10, 30, 12, 0))).toBe(1);
    expect(puzzleNumber(new Date(2020, 0, 1))).toBe(1);
  });

  it("다음 문제까지 남은 시간 (현지 자정 기준)", () => {
    expect(msUntilNextPuzzle(new Date(2026, 11, 1, 23, 0))).toBe(3_600_000);
  });

  it("현지 날짜 키", () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("시드와 PRNG", () => {
  it("같은 게임·번호면 같은 수열, 다른 게임이면 다른 수열", () => {
    const a = mulberry32(seedFor("hex-guess", 5));
    const b = mulberry32(seedFor("hex-guess", 5));
    const c = mulberry32(seedFor("color-mix", 5));
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    expect(c()).not.toBe(xs[0]);
    for (const x of xs) expect(x >= 0 && x < 1).toBe(true);
  });
});
