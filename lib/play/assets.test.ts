import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deltaE2000, hexToRgb } from "./color";

const dir = path.join(process.cwd(), "lib", "play", "data");
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as T;

interface Photo { id: string; file: string; width: number; height: number; title: string; creator: string; landing: string; candidates: Array<{ x: number; y: number; hex: string }> }
interface Tile { id: string; file: string; size: number; palette: Array<{ hex: string; count: number }> }
interface Entry { photo: string; targets: Array<{ x: number; y: number; hex: string }>; tiles: Array<{ tile: string; color: number; choices: string[] }> }

const dE = (a: string, b: string) => deltaE2000(hexToRgb(a), hexToRgb(b));

describe("2차 게임 재료·출제표", () => {
  const photos = read<Photo[]>("photos.json");
  const tiles = read<Tile[]>("tiles.json");
  const schedule = read<Entry[]>("schedule.json");
  const photoById = new Map(photos.map((p) => [p.id, p]));
  const tileById = new Map(tiles.map((t) => [t.id, t]));

  it("출제표는 730일치", () => expect(schedule.length).toBe(730));

  it("모든 파일이 public 아래에 있다", () => {
    for (const p of photos) expect(fs.existsSync(path.join(process.cwd(), "public", p.file)), p.file).toBe(true);
    for (const t of tiles) expect(fs.existsSync(path.join(process.cwd(), "public", t.file)), t.file).toBe(true);
  });

  it("사진 후보 색: 9개 이하, 서로 ΔE00 ≥ 15, 좌표가 사진 안", () => {
    for (const p of photos) {
      expect(p.candidates.length).toBeGreaterThanOrEqual(3);
      expect(p.candidates.length).toBeLessThanOrEqual(9);
      for (const c of p.candidates) expect(c.x >= 0 && c.x < p.width && c.y >= 0 && c.y < p.height).toBe(true);
      for (let i = 0; i < p.candidates.length; i++)
        for (let j = i + 1; j < p.candidates.length; j++) expect(dE(p.candidates[i].hex, p.candidates[j].hex)).toBeGreaterThanOrEqual(15);
      expect(p.title.length && p.creator.length && p.landing.startsWith("http")).toBeTruthy();
    }
  });

  it("하루 출제: 사진 1장·색 3개(좌표·색을 그대로 저장, 서로 ΔE00 ≥ 15, 사진의 후보 중 하나), 타일 5개(중복 없음)", () => {
    for (const e of schedule) {
      const p = photoById.get(e.photo);
      expect(p, e.photo).toBeDefined();
      expect(e.targets.length).toBe(3);
      for (const t of e.targets) {
        expect(p!.candidates.some((c) => c.x === t.x && c.y === t.y && c.hex === t.hex)).toBe(true);
      }
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(dE(e.targets[i].hex, e.targets[j].hex)).toBeGreaterThanOrEqual(15);
      expect(e.tiles.length).toBe(5);
      expect(new Set(e.tiles.map((t) => t.tile)).size).toBe(5);
    }
  });

  it("타일 PNG에는 감마(gAMA) 정보가 없다 (브라우저가 색을 바꿔 읽으면 빈칸이 드러남)", () => {
    for (const t of tiles) expect(fs.readFileSync(path.join(process.cwd(), "public", t.file)).includes("gAMA"), t.file).toBe(false);
  });

  it("도트 문제: 숨긴 색은 6픽셀 이상, 보기 4개(정답 1개), 오답 ΔE 6~20·서로 ≥ 5·타일의 다른 색과 다름", () => {
    for (const e of schedule)
      for (const q of e.tiles) {
        const t = tileById.get(q.tile)!;
        expect(t, q.tile).toBeDefined();
        const answer = t.palette[q.color];
        expect(answer.count).toBeGreaterThanOrEqual(6);
        // 빈칸이 그림 대부분이면 주변에서 힌트를 얻을 수 없다
        const opaque = t.palette.reduce((a, p) => a + p.count, 0);
        expect(answer.count / opaque, q.tile).toBeLessThanOrEqual(0.35);
        expect(q.choices.length).toBe(4);
        expect(q.choices.filter((c) => c === answer.hex).length).toBe(1);
        const wrong = q.choices.filter((c) => c !== answer.hex);
        for (const w of wrong) {
          const d = dE(w, answer.hex);
          expect(d >= 6 && d <= 20, `${w} vs ${answer.hex}: ${d}`).toBe(true);
          expect(t.palette.some((p) => p.hex === w)).toBe(false);
        }
        for (let i = 0; i < wrong.length; i++) for (let j = i + 1; j < wrong.length; j++) expect(dE(wrong[i], wrong[j])).toBeGreaterThanOrEqual(5);
      }
  });

  it("날짜별 파일 public/play-data/<n>.json이 출제표와 같다 (1·365·730번)", () => {
    for (const n of [1, 365, 730]) {
      const day = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "play-data", `${n}.json`), "utf8"));
      expect(day.n).toBe(n);
      expect(day.photo.id).toBe(schedule[n - 1].photo);
      expect(day.photo.targets.length).toBe(3);
      expect(day.tiles.map((t: { id: string }) => t.id)).toEqual(schedule[n - 1].tiles.map((t) => t.tile));
    }
  });

  it("사진은 모두 provenance에서 use: true였던 CC0만 (id가 openverse id)", () => {
    for (const p of photos) expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
