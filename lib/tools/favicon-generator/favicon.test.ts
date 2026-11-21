import { describe, expect, it } from "vitest";
import { ICO_ENTRY_SIZE, ICO_HEADER_SIZE, encodeMultiIco, parseIco } from "./ico";
import { clipBox, computePlacement } from "./layout";
import { buildHtmlSnippet, buildManifest, normalizeBase } from "./manifest";

/** 테스트용 가짜 PNG: 시그니처 뒤에 크기를 알 수 있게 바이트를 채운다 */
function fakePng(len: number, fill: number): Uint8Array {
  const b = new Uint8Array(len).fill(fill);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return b;
}

describe("encodeMultiIco", () => {
  it("헤더·디렉터리·오프셋을 올바르게 쓴다", () => {
    const a = fakePng(100, 1);
    const b = fakePng(250, 2);
    const c = fakePng(400, 3);
    // 일부러 순서를 섞어 넣는다 → 작은 것부터 정렬돼야 한다
    const ico = encodeMultiIco([
      { width: 48, height: 48, png: c },
      { width: 16, height: 16, png: a },
      { width: 32, height: 32, png: b },
    ]);
    const { count, entries } = parseIco(ico);
    expect(count).toBe(3);
    expect(entries.map((e) => e.width)).toEqual([16, 32, 48]);
    expect(entries.map((e) => e.height)).toEqual([16, 32, 48]);
    expect(entries.map((e) => e.size)).toEqual([100, 250, 400]);
    const tableEnd = ICO_HEADER_SIZE + ICO_ENTRY_SIZE * 3;
    expect(entries[0].offset).toBe(tableEnd);
    expect(entries[1].offset).toBe(tableEnd + 100);
    expect(entries[2].offset).toBe(tableEnd + 350);
    expect(ico.length).toBe(tableEnd + 750);
    for (const e of entries) {
      expect(e.planes).toBe(1);
      expect(e.bitCount).toBe(32);
      expect(e.colorCount).toBe(0);
      // 각 항목 위치에 PNG 시그니처가 있어야 한다
      expect(ico[e.offset]).toBe(0x89);
      expect(String.fromCharCode(...ico.slice(e.offset + 1, e.offset + 4))).toBe("PNG");
    }
    // 데이터가 섞이지 않았는지
    expect(ico[entries[1].offset + 50]).toBe(2);
    expect(ico[entries[2].offset + 399]).toBe(3);
  });

  it("256px은 디렉터리에 0으로 기록하고 다시 읽으면 256", () => {
    const ico = encodeMultiIco([{ width: 256, height: 256, png: fakePng(20, 0) }]);
    expect(ico[ICO_HEADER_SIZE]).toBe(0);
    expect(ico[ICO_HEADER_SIZE + 1]).toBe(0);
    expect(parseIco(ico).entries[0].width).toBe(256);
  });

  it("잘못된 입력을 거부한다", () => {
    expect(() => encodeMultiIco([])).toThrow();
    expect(() => encodeMultiIco([{ width: 512, height: 512, png: fakePng(20, 0) }])).toThrow();
    expect(() => encodeMultiIco([{ width: 16, height: 16, png: new Uint8Array(20) }])).toThrow();
  });

  it("parseIco는 ICO가 아니면 예외", () => {
    expect(() => parseIco(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]))).toThrow();
  });
});

describe("computePlacement", () => {
  it("contain: 가로로 긴 원본을 가운데에 맞춘다", () => {
    expect(computePlacement(200, 100, 32, { fit: "contain", padding: 0, pixelArt: false })).toEqual({ dx: 0, dy: 8, dw: 32, dh: 16 });
  });
  it("contain + 여백 10%", () => {
    // 32px의 10% ≈ 3px → 상자 26px
    expect(computePlacement(100, 100, 32, { fit: "contain", padding: 10, pixelArt: false })).toEqual({ dx: 3, dy: 3, dw: 26, dh: 26 });
  });
  it("cover: 짧은 변을 채우고 넘친다", () => {
    const p = computePlacement(200, 100, 32, { fit: "cover", padding: 0, pixelArt: false });
    expect(p.dh).toBe(32);
    expect(p.dw).toBe(64);
    expect(p.dx).toBe(-16);
    expect(clipBox(32, 0)).toEqual({ dx: 0, dy: 0, dw: 32, dh: 32 });
  });
  it("도트 모드: 정수배로만 키운다", () => {
    // 16px 원본을 180px에 → 11.25배가 아니라 11배
    expect(computePlacement(16, 16, 180, { fit: "contain", padding: 0, pixelArt: true })).toEqual({ dx: 2, dy: 2, dw: 176, dh: 176 });
    // 줄일 때는 정수배 제한 없음
    expect(computePlacement(64, 64, 16, { fit: "contain", padding: 0, pixelArt: true }).dw).toBe(16);
  });
});

describe("manifest·HTML", () => {
  it("기본 경로와 아이콘 목록", () => {
    const m = JSON.parse(buildManifest({ name: "My Game", themeColor: "#112233", backgroundColor: "#FFFFFF" }));
    expect(m.name).toBe("My Game");
    expect(m.icons.map((i: { src: string }) => i.src)).toEqual(["/icon-192.png", "/icon-512.png"]);
    expect(m.background_color).toBe("#ffffff");
    expect(m.theme_color).toBe("#112233");
  });
  it("이름이 없으면 name을 넣지 않고, 잘못된 색은 기본값", () => {
    const m = JSON.parse(buildManifest({ themeColor: "red", backgroundColor: "#000000" }));
    expect(m.name).toBeUndefined();
    expect(m.theme_color).toBe("#ffffff");
  });
  it("SVG 유무에 따라 HTML이 달라진다", () => {
    expect(buildHtmlSnippet({ hasSvg: false, themeColor: "#ffffff" })).not.toContain("icon.svg");
    const s = buildHtmlSnippet({ hasSvg: true, themeColor: "#ffffff", basePath: "game" });
    expect(s).toContain('<link rel="icon" href="/game/icon.svg" type="image/svg+xml">');
    expect(s).toContain('href="/game/favicon.ico" sizes="32x32"');
  });
  it("normalizeBase", () => {
    expect(normalizeBase("")).toBe("/");
    expect(normalizeBase("/a")).toBe("/a/");
    expect(normalizeBase("https://x.dev/a")).toBe("https://x.dev/a/");
  });
});
