import { describe, expect, it } from "vitest";
import { blit, computeGrid, cropRect, frameName, isRectTransparent, packLayout, sheetJson, type RGBAImage } from "./sheet";

function blank(w: number, h: number): RGBAImage {
  return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
}

function solid(w: number, h: number, rgba: number[]): RGBAImage {
  const img = blank(w, h);
  for (let i = 0; i < w * h; i++) img.data.set(rgba, i * 4);
  return img;
}

describe("computeGrid – 칸 크기", () => {
  it("여백·간격 없이 딱 나누어떨어지는 시트", () => {
    const g = computeGrid(128, 64, { mode: "size", cellW: 32, cellH: 32, margin: 0, spacing: 0 });
    expect([g.cols, g.rows]).toEqual([4, 2]);
    expect(g.cells[5]).toMatchObject({ x: 32, y: 32, w: 32, h: 32, col: 1, row: 1, index: 5 });
    expect([g.leftoverX, g.leftoverY]).toEqual([0, 0]);
  });

  it("margin 2, spacing 1: 2 + 4×16 + 3×1 + 2 = 71", () => {
    const g = computeGrid(71, 37, { mode: "size", cellW: 16, cellH: 16, margin: 2, spacing: 1 });
    expect([g.cols, g.rows]).toEqual([4, 2]);
    expect(g.cells.map((c) => c.x).slice(0, 4)).toEqual([2, 19, 36, 53]);
    expect(g.cells[4].y).toBe(19);
    // 오른쪽 여백 2px은 남는 영역으로 보고한다
    expect([g.leftoverX, g.leftoverY]).toEqual([2, 2]);
  });

  it("마지막 칸이 다 들어가지 않으면 버리고 남는 px을 알린다", () => {
    const g = computeGrid(100, 32, { mode: "size", cellW: 32, cellH: 32, margin: 0, spacing: 0 });
    expect(g.cols).toBe(3);
    expect(g.leftoverX).toBe(4);
  });

  it("칸이 이미지보다 크면 칸이 없다", () => {
    expect(computeGrid(10, 10, { mode: "size", cellW: 32, cellH: 32, margin: 0, spacing: 0 }).cells).toHaveLength(0);
    expect(computeGrid(10, 10, { mode: "size", cellW: 0, cellH: 32, margin: 0, spacing: 0 }).cells).toHaveLength(0);
  });
});

describe("computeGrid – 칸 개수", () => {
  it("네 변의 margin과 spacing을 빼고 나눈다", () => {
    const g = computeGrid(71, 37, { mode: "count", cols: 4, rows: 2, margin: 2, spacing: 1 });
    expect([g.cellW, g.cellH]).toEqual([16, 16]);
    expect([g.leftoverX, g.leftoverY]).toEqual([2, 2]);
  });

  it("나누어떨어지지 않으면 내림하고 남는 px을 알린다", () => {
    const g = computeGrid(100, 50, { mode: "count", cols: 3, rows: 1, margin: 0, spacing: 0 });
    expect(g.cellW).toBe(33);
    expect(g.leftoverX).toBe(1);
  });
});

describe("픽셀 도우미", () => {
  it("투명 칸 판정과 잘라내기", () => {
    const img = blank(4, 2);
    img.data.set([1, 2, 3, 255], (1 * 4 + 3) * 4); // (3,1)
    expect(isRectTransparent(img, { x: 0, y: 0, w: 2, h: 2 })).toBe(true);
    expect(isRectTransparent(img, { x: 2, y: 0, w: 2, h: 2 })).toBe(false);
    const c = cropRect(img, { x: 2, y: 1, w: 2, h: 1 });
    expect(Array.from(c.data)).toEqual([0, 0, 0, 0, 1, 2, 3, 255]);
  });

  it("frameName은 개수에 맞춰 자릿수를 늘린다", () => {
    expect(frameName("hero", 0, 12)).toBe("hero_000.png");
    expect(frameName("hero", 1234, 1500)).toBe("hero_1234.png");
  });
});

describe("packLayout", () => {
  it("grid: 같은 크기 프레임을 padding과 함께 배치한다", () => {
    const sizes = Array.from({ length: 5 }, () => ({ w: 16, h: 16 }));
    const r = packLayout(sizes, { columns: 3, padding: 2, layout: "grid" });
    expect([r.width, r.height]).toEqual([2 + 3 * 18, 2 + 2 * 18]);
    expect(r.rects[4]).toEqual({ x: 20, y: 20, w: 16, h: 16 });
  });

  it("grid: 작은 프레임은 칸 가운데에 놓는다", () => {
    const r = packLayout([{ w: 16, h: 16 }, { w: 8, h: 10 }], { columns: 2, padding: 0, layout: "grid" });
    expect(r.rects[1]).toEqual({ x: 16 + 4, y: 3, w: 8, h: 10 });
  });

  it("rows: 줄마다 프레임 폭대로 붙이고 줄 높이는 가장 큰 프레임", () => {
    const r = packLayout(
      [{ w: 10, h: 5 }, { w: 20, h: 8 }, { w: 4, h: 4 }],
      { columns: 2, padding: 1, layout: "rows" },
    );
    expect(r.rects).toEqual([
      { x: 1, y: 1, w: 10, h: 5 },
      { x: 12, y: 1, w: 20, h: 8 },
      { x: 1, y: 10, w: 4, h: 4 },
    ]);
    expect([r.width, r.height]).toEqual([33, 15]);
  });

  it("auto: 정사각형에 가까운 열 수를 고른다", () => {
    const sizes = Array.from({ length: 16 }, () => ({ w: 32, h: 32 }));
    expect(packLayout(sizes, { columns: "auto", padding: 0, layout: "grid" }).columns).toBe(4);
    const wide = Array.from({ length: 8 }, () => ({ w: 64, h: 16 }));
    // 64×16 프레임 8개: 1열 64×128, 2열 128×64 → 긴 변 128을 넘는 배치는 고르지 않는다
    const r = packLayout(wide, { columns: "auto", padding: 0, layout: "grid" });
    expect(Math.max(r.width, r.height)).toBeLessThanOrEqual(128);
  });

  it("열 수가 프레임 수보다 크면 프레임 수로 줄인다", () => {
    expect(packLayout([{ w: 4, h: 4 }], { columns: 10, padding: 0, layout: "grid" }).width).toBe(4);
  });

  it("합친 시트를 같은 margin·spacing으로 다시 자르면 원래 프레임이 나온다", () => {
    const frames = [solid(8, 8, [255, 0, 0, 255]), solid(8, 8, [0, 255, 0, 255]), solid(8, 8, [0, 0, 255, 128])];
    const res = packLayout(frames.map((f) => ({ w: f.width, h: f.height })), { columns: 2, padding: 3, layout: "grid" });
    const sheet = blank(res.width, res.height);
    frames.forEach((f, i) => blit(sheet, f, res.rects[i].x, res.rects[i].y));
    const g = computeGrid(sheet.width, sheet.height, { mode: "size", cellW: 8, cellH: 8, margin: 3, spacing: 3 });
    expect(g.cells).toHaveLength(4);
    frames.forEach((f, i) => expect(Array.from(cropRect(sheet, g.cells[i]).data)).toEqual(Array.from(f.data)));
    expect(isRectTransparent(sheet, g.cells[3])).toBe(true);
    const json = sheetJson(["a", "b", "c"], res);
    expect(json.size).toEqual({ w: res.width, h: res.height });
    expect(json.frames[2]).toEqual({ name: "c", ...res.rects[2] });
  });
});
