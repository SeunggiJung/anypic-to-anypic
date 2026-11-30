/**
 * 2차 게임의 날짜별 문제: public/play-data/<번호>.json (scripts/build-play-assets.ts가 만듦).
 * 출제표는 730일치라 그 뒤로는 처음으로 돌아간다(재료를 늘릴 때 스크립트를 다시 돌리면 지난 날짜는 보존).
 */
export const SCHEDULE_DAYS = 730;

export interface DayData {
  n: number;
  photo: {
    id: string;
    file: string;
    width: number;
    height: number;
    title: string;
    creator: string;
    landing: string;
    targets: Array<{ x: number; y: number; hex: string }>;
  };
  tiles: Array<{ id: string; file: string; size: number; palette: string[]; color: number; choices: string[] }>;
}

export function dayFileIndex(n: number): number {
  return ((n - 1) % SCHEDULE_DAYS) + 1;
}

const isHex = (v: unknown) => typeof v === "string" && /^#[0-9A-F]{6}$/.test(v);
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);

export function isDayData(v: unknown): v is DayData {
  const d = v as DayData;
  if (!d || !isNum(d.n) || !d.photo || !Array.isArray(d.tiles)) return false;
  const p = d.photo;
  if (typeof p.file !== "string" || !isNum(p.width) || !isNum(p.height) || !Array.isArray(p.targets) || p.targets.length !== 3) return false;
  if (!p.targets.every((t) => isNum(t.x) && isNum(t.y) && isHex(t.hex))) return false;
  if (d.tiles.length !== 5) return false;
  return d.tiles.every(
    (t) =>
      typeof t.file === "string" &&
      isNum(t.size) &&
      Array.isArray(t.palette) &&
      t.palette.every(isHex) &&
      isNum(t.color) &&
      t.color >= 0 &&
      t.color < t.palette.length &&
      Array.isArray(t.choices) &&
      t.choices.length === 4 &&
      t.choices.every(isHex),
  );
}

/** 그날 문제 파일을 읽는다 (같은 사이트의 정적 파일 GET, 서버로 보내는 것은 없음) */
export async function fetchDay(n: number): Promise<DayData | null> {
  try {
    const res = await fetch(`/play-data/${dayFileIndex(n)}.json`);
    if (!res.ok) return null;
    const v: unknown = await res.json();
    return isDayData(v) ? v : null;
  } catch {
    return null;
  }
}
