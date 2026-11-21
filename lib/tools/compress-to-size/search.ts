/**
 * 목표 용량 맞추기 탐색 (순수 로직, 브라우저·Node 어디서나 동작).
 *
 * 1. 지금 크기에서 가장 높은 품질로 저장해 본다 → 목표 이하면 끝.
 * 2. 가장 낮은 허용 품질로 저장해 본다 → 그래도 넘치면 가로·세로를 줄이고 1로 돌아간다.
 * 3. 둘 사이에서 품질을 이분 탐색해 목표 이하인 가장 높은 품질을 찾는다.
 *
 * 실제 인코딩은 주입한 encode 함수가 한다 (브라우저: canvas.toBlob, 측정 스크립트: sharp, 테스트: 가짜 함수).
 * Node의 타입 제거 실행으로도 불러올 수 있게 import·enum 없이 작성한다.
 */

export interface EncodeOutcome {
  /** 인코딩 결과 바이트 수 */
  size: number;
}

/** quality는 0~1 */
export type Encoder<T extends EncodeOutcome> = (width: number, height: number, quality: number) => Promise<T>;

export interface SearchOptions {
  /** 목표 바이트 수 (이 값 이하) */
  targetBytes: number;
  /** 이보다 낮은 품질은 쓰지 않고 크기를 줄인다 (기본 0.4) */
  minQuality?: number;
  /** 시작 품질 (기본 0.92) */
  maxQuality?: number;
  /** 품질 이분 탐색 횟수 (기본 7) */
  iterations?: number;
  /** 크기를 줄일 때 한 번에 곱하는 최대 비율 (기본 0.85) */
  scaleStep?: number;
  /** 한 번에 줄이는 최소 비율. 크게 넘칠 때도 이보다 더 급하게 줄이지는 않는다 (기본 0.5) */
  minScaleStep?: number;
  /** 긴 변이 이보다 작아지면 포기한다 (기본 16px) */
  minLongEdge?: number;
}

export interface SearchResult<T extends EncodeOutcome> {
  output: T;
  quality: number;
  width: number;
  height: number;
  /** 목표 이하를 달성했는지 */
  met: boolean;
  /** 크기를 줄였는지 (원본 또는 긴 변 제한 크기보다 작아졌는지) */
  downscaled: boolean;
  /** encode 호출 횟수 */
  attempts: number;
}

export const DEFAULTS = {
  minQuality: 0.4,
  maxQuality: 0.92,
  iterations: 7,
  scaleStep: 0.85,
  minScaleStep: 0.5,
  minLongEdge: 16,
} as const;

/** 긴 변이 maxLongEdge를 넘으면 비율을 유지하며 줄인 크기. 제한이 없거나 이미 작으면 그대로. */
export function fitLongEdge(width: number, height: number, maxLongEdge?: number | null): { width: number; height: number } {
  const long = Math.max(width, height);
  if (!maxLongEdge || maxLongEdge <= 0 || long <= maxLongEdge) return { width, height };
  return scaleDims(width, height, maxLongEdge / long);
}

export function scaleDims(width: number, height: number, factor: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}

/**
 * 가장 낮은 품질로도 목표를 넘을 때 다음 크기 비율.
 * 용량은 대략 픽셀 수(가로×세로)에 비례하므로 √(목표/현재)가 한 번에 맞출 추정치다.
 * 기본은 0.85배씩 줄이고, 크게 넘칠 때만 추정치를 따라 더 줄이되 절반 아래로는 한 번에 내려가지 않는다.
 */
export function nextScale(size: number, targetBytes: number, scaleStep: number = DEFAULTS.scaleStep, minScaleStep: number = DEFAULTS.minScaleStep): number {
  const estimate = Math.sqrt(targetBytes / size);
  return Math.min(scaleStep, Math.max(minScaleStep, estimate));
}

/** 품질을 0.01 단위로 맞춘다 (브라우저 JPEG 인코더는 어차피 정수 퍼센트로 반올림한다) */
const q2 = (q: number) => Math.round(q * 100) / 100;

export async function compressToTarget<T extends EncodeOutcome>(
  srcWidth: number,
  srcHeight: number,
  encode: Encoder<T>,
  options: SearchOptions,
): Promise<SearchResult<T>> {
  const target = options.targetBytes;
  if (!(target > 0)) throw new RangeError("targetBytes must be positive");
  const minQ = q2(options.minQuality ?? DEFAULTS.minQuality);
  const maxQ = q2(options.maxQuality ?? DEFAULTS.maxQuality);
  if (!(minQ > 0 && minQ <= maxQ && maxQ <= 1)) throw new RangeError("0 < minQuality <= maxQuality <= 1");
  const iterations = options.iterations ?? DEFAULTS.iterations;
  const scaleStep = options.scaleStep ?? DEFAULTS.scaleStep;
  const minScaleStep = options.minScaleStep ?? DEFAULTS.minScaleStep;
  const minLongEdge = options.minLongEdge ?? DEFAULTS.minLongEdge;

  let width = srcWidth;
  let height = srcHeight;
  let attempts = 0;
  const run = async (q: number) => {
    attempts++;
    return encode(width, height, q);
  };
  const done = (output: T, quality: number, met: boolean): SearchResult<T> => ({
    output,
    quality,
    width,
    height,
    met,
    downscaled: width !== srcWidth || height !== srcHeight,
    attempts,
  });

  for (;;) {
    const high = await run(maxQ);
    if (high.size <= target) return done(high, maxQ, true);
    if (minQ === maxQ) {
      // 품질 범위가 한 점이면 바로 크기 줄이기로
      if (!shrink(high.size)) return done(high, maxQ, false);
      continue;
    }

    const low = await run(minQ);
    if (low.size > target) {
      if (!shrink(low.size)) return done(low, minQ, false);
      continue;
    }

    // low는 맞고 high는 넘친다 → 사이에서 목표 이하인 가장 높은 품질을 찾는다
    let lo = minQ;
    let hi = maxQ;
    let best = low;
    for (let i = 0; i < iterations; i++) {
      const mid = q2((lo + hi) / 2);
      if (mid <= lo || mid >= hi) break;
      const r = await run(mid);
      if (r.size <= target) {
        lo = mid;
        best = r;
      } else {
        hi = mid;
      }
    }
    return done(best, lo, true);
  }

  /** 크기를 한 단계 줄인다. 더 줄일 수 없으면 false. */
  function shrink(size: number): boolean {
    const long = Math.max(width, height);
    if (long <= minLongEdge) return false;
    let next = scaleDims(width, height, nextScale(size, target, scaleStep, minScaleStep));
    if (Math.max(next.width, next.height) < minLongEdge) next = scaleDims(width, height, minLongEdge / long);
    if (next.width === width && next.height === height) return false;
    width = next.width;
    height = next.height;
    return true;
  }
}

/** 화면 표시용 KB(1KB = 1000바이트). 이 도구는 KB를 1000바이트로 계산한다. */
export const KB = 1000;

export function kbToBytes(kb: number): number {
  return Math.round(kb * KB);
}
