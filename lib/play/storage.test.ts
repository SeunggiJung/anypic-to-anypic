import { describe, expect, it } from "vitest";
import { PLAY_STORAGE_KEY, getResult, safeJson, loadProgress, loadStore, saveProgress, saveResult, streak, type PlayStore } from "./storage";

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const throwing = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
} as unknown as Storage;

const r = (score: number | null) => ({ score, detail: "", finishedAt: "2026-12-01T00:00:00.000Z" });

describe("게임 기록 저장소", () => {
  it("저장한 결과를 다시 읽는다 (키 하나)", () => {
    const s = memoryStorage();
    saveResult("hex-guess", 3, r(4), s);
    expect(getResult("hex-guess", 3, s)?.score).toBe(4);
    expect(s.getItem(PLAY_STORAGE_KEY)).toContain("hex-guess");
    expect(PLAY_STORAGE_KEY).toBe("anypic.play.v1");
  });

  it("저장소가 예외를 던져도 읽기는 빈 기록, 쓰기는 조용히 무시", () => {
    expect(loadStore(throwing)).toEqual({ results: {}, inProgress: {} });
    expect(() => saveResult("color-mix", 1, r(90), throwing)).not.toThrow();
    expect(() => saveProgress("color-mix", 1, { a: 1 }, throwing)).not.toThrow();
    expect(loadProgress("color-mix", 1, throwing)).toBeNull();
  });

  it("저장소가 없어도(null) 동작한다", () => {
    expect(loadStore(null)).toEqual({ results: {}, inProgress: {} });
    expect(() => saveResult("color-mix", 1, r(90), null)).not.toThrow();
  });

  it("깨진 JSON은 빈 기록으로", () => {
    const s = memoryStorage();
    s.setItem(PLAY_STORAGE_KEY, "{not json");
    expect(loadStore(s)).toEqual({ results: {}, inProgress: {} });
  });

  it("진행 상태는 같은 번호일 때만 돌려주고, 끝내면 지운다", () => {
    const s = memoryStorage();
    saveProgress("gradient-sort", 7, { order: [0, 2, 1] }, s);
    expect(loadProgress<{ order: number[] }>("gradient-sort", 7, s)).toEqual({ order: [0, 2, 1] });
    expect(loadProgress("gradient-sort", 8, s)).toBeNull();
    saveResult("gradient-sort", 7, r(3), s);
    expect(loadProgress("gradient-sort", 7, s)).toBeNull();
  });
});

describe("연속 기록", () => {
  const store = (days: Record<string, number[]>): PlayStore => ({
    results: Object.fromEntries(Object.entries(days).map(([g, ns]) => [g, Object.fromEntries(ns.map((n) => [n, r(1)]))])),
    inProgress: {},
  });

  it("오늘까지 이어진 날 수", () => expect(streak(store({ "color-mix": [3, 4], "hex-guess": [5] }), 5)).toBe(3));
  it("오늘 아직 안 했으면 어제까지", () => expect(streak(store({ "color-mix": [3, 4, 5] }), 6)).toBe(3));
  it("빈 날이 있으면 끊긴다", () => expect(streak(store({ "color-mix": [3, 5] }), 5)).toBe(1));
  it("기록이 없으면 0", () => expect(streak(store({}), 5)).toBe(0));
  it("HEX 실패(점수 null)도 끝낸 게임으로 센다", () => {
    const s: PlayStore = { results: { "hex-guess": { 5: r(null) } }, inProgress: {} };
    expect(streak(s, 5)).toBe(1);
  });
});

describe("저장된 값 안전하게 읽기", () => {
  const isArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
  it("깨진 JSON이나 모양이 다른 값은 null", () => {
    expect(safeJson("{oops", isArr)).toBeNull();
    expect(safeJson('{"a":1}', isArr)).toBeNull();
    expect(safeJson(undefined, isArr)).toBeNull();
  });
  it("모양이 맞으면 값", () => expect(safeJson('["A","B"]', isArr)).toEqual(["A", "B"]));
});
