/** 색 섞기: HSL 슬라이더로 목표 색 만들기. 기회 3번, 최고 점수가 남는다 */

export const MAX_TRIES = 3;

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** 목표 색: 색상 무작위, 채도 25~90, 밝기 25~75 (회색·극단 제외), 모두 정수 */
export function colorMixTarget(rand: () => number): Hsl {
  return { h: Math.floor(rand() * 360), s: 25 + Math.floor(rand() * 66), l: 25 + Math.floor(rand() * 51) };
}

/** 점수 = 100 − 2×ΔE00, 0~100 */
export function colorMixScore(dE: number): number {
  return Math.min(100, Math.max(0, Math.round(100 - 2 * dE)));
}

export function colorMixEmoji(score: number): "🟩" | "🟨" | "🟥" {
  return score >= 90 ? "🟩" : score >= 70 ? "🟨" : "🟥";
}
