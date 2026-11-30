import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GAME_SLUGS } from "./games";
import { meanAt } from "./photoColor";
import { PIXEL_QUESTIONS, pixelEmoji } from "./pixelFill";
import { SCHEDULE_DAYS, dayFileIndex, isDayData } from "./schedule";

describe("2차 게임 런타임", () => {
  it("게임은 5개", () => expect([...GAME_SLUGS]).toEqual(["color-mix", "hex-guess", "gradient-sort", "photo-color", "pixel-fill"]));

  it("날짜 파일 번호: 730일 뒤에는 처음으로 돌아간다", () => {
    expect(SCHEDULE_DAYS).toBe(730);
    expect(dayFileIndex(1)).toBe(1);
    expect(dayFileIndex(730)).toBe(730);
    expect(dayFileIndex(731)).toBe(1);
    expect(dayFileIndex(1461)).toBe(1);
  });

  it("날짜 파일 모양 검사: 실제 파일은 통과, 깨진 값은 거절", () => {
    const day = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "play-data", "1.json"), "utf8"));
    expect(isDayData(day)).toBe(true);
    expect(isDayData({ ...day, tiles: [] })).toBe(false);
    expect(isDayData({ n: 1 })).toBe(false);
    expect(isDayData(null)).toBe(false);
  });

  it("5×5 평균: 가장자리에서는 그림 안의 픽셀만", () => {
    // 3×3 RGBA, 왼쪽 위만 흰색, 나머지 검정
    const w = 3, h = 3;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data[i * 4 + 3] = 255;
    data[0] = data[1] = data[2] = 255;
    expect(meanAt(data, w, h, 0, 0)).toEqual({ r: 28, g: 28, b: 28 }); // 255 / 9
    expect(meanAt(data, w, h, 0, 0, 0)).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("도트: 하루 5문제, 맞음 🟩 틀림 ⬜", () => {
    expect(PIXEL_QUESTIONS).toBe(5);
    expect(pixelEmoji(true)).toBe("🟩");
    expect(pixelEmoji(false)).toBe("⬜");
  });
});
