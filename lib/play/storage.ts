import type { GameSlug } from "./games";

/**
 * 게임 기록은 이 키 하나에 JSON으로 브라우저에만 저장한다(서버로 보내지 않음).
 * 사생활 보호 모드 등으로 저장소가 막혀도 게임은 돌아가야 하므로 모든 접근을 try/catch로 감싼다.
 */
export const PLAY_STORAGE_KEY = "anypic.play.v1";

export interface GameResult {
  /** 게임별 점수. null = 실패(HEX 맞히기 6번 모두 틀림) */
  score: number | null;
  /** 공유 문구 등에 쓰는 게임별 요약 */
  detail: string;
  finishedAt: string;
}

export interface PlayStore {
  results: Partial<Record<GameSlug, Record<number, GameResult>>>;
  inProgress: Partial<Record<GameSlug, { n: number; state: unknown }>>;
}

const empty = (): PlayStore => ({ results: {}, inProgress: {} });

function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadStore(storage: Storage | null = defaultStorage()): PlayStore {
  try {
    const raw = storage?.getItem(PLAY_STORAGE_KEY);
    if (!raw) return empty();
    const v = JSON.parse(raw) as Partial<PlayStore>;
    return { results: v.results ?? {}, inProgress: v.inProgress ?? {} };
  } catch {
    return empty();
  }
}

function write(store: PlayStore, storage: Storage | null) {
  try {
    storage?.setItem(PLAY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* 저장 못 해도 게임은 계속 */
  }
}

export function saveResult(slug: GameSlug, n: number, result: GameResult, storage: Storage | null = defaultStorage()): void {
  const s = loadStore(storage);
  s.results[slug] = { ...(s.results[slug] ?? {}), [n]: result };
  if (s.inProgress[slug]?.n === n) delete s.inProgress[slug];
  write(s, storage);
}

export function getResult(slug: GameSlug, n: number, storage: Storage | null = defaultStorage()): GameResult | null {
  return loadStore(storage).results[slug]?.[n] ?? null;
}

export function saveProgress(slug: GameSlug, n: number, state: unknown, storage: Storage | null = defaultStorage()): void {
  const s = loadStore(storage);
  s.inProgress[slug] = { n, state };
  write(s, storage);
}

export function loadProgress<T>(slug: GameSlug, n: number, storage: Storage | null = defaultStorage()): T | null {
  const p = loadStore(storage).inProgress[slug];
  return p && p.n === n ? (p.state as T) : null;
}

/** 하나라도 끝낸 날이 오늘(또는 오늘 아직 안 했으면 어제)까지 이어진 일수 */
export function streak(store: PlayStore, today: number): number {
  const done = new Set<number>();
  for (const byN of Object.values(store.results)) for (const n of Object.keys(byN ?? {})) done.add(Number(n));
  let day = done.has(today) ? today : today - 1;
  let count = 0;
  while (done.has(day)) {
    count++;
    day--;
  }
  return count;
}

/** 저장된 JSON 문자열을 읽어 모양까지 확인한다. 깨졌거나 모양이 다르면 null(새 판으로 시작) */
export function safeJson<T>(text: string | null | undefined, isValid: (v: unknown) => v is T): T | null {
  if (!text) return null;
  try {
    const v: unknown = JSON.parse(text);
    return isValid(v) ? v : null;
  } catch {
    return null;
  }
}
