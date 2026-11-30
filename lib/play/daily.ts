import type { GameSlug } from "./games";

/** 1번 문제의 날짜. 기록과 공유 문구가 번호에 묶이므로 출시 후 바꾸지 않는다 */
export const PLAY_EPOCH = "2026-11-30";

const DAY = 86_400_000;

function epochUtc(): number {
  const [y, m, d] = PLAY_EPOCH.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** 기기의 현지 날짜 기준 오늘의 문제 번호 (기준일보다 이르면 1) */
export function puzzleNumber(now: Date): number {
  const local = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.round((local - epochUtc()) / DAY) + 1);
}

/** 기기 날짜가 1번 문제 날짜보다 이르면 true — 이때는 기록을 남기지 않는 미리보기로 연다(1번 기록을 미리 써 버리지 않도록) */
export function isBeforeEpoch(now: Date): boolean {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) < epochUtc();
}

/** 현지 자정까지 남은 밀리초 */
export function msUntilNextPuzzle(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

export function localDayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 문자열 → 32비트 시드 (FNV-1a) */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function seedFor(slug: GameSlug, n: number): number {
  return hashString(`${slug}:${n}`);
}

/** 0 이상 1 미만의 난수를 내는 결정적 PRNG */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
