import { deltaE2000, oklabToRgb, oklchToRgb, rgbToOklab, type RGB } from "./color";

/** 그라데이션 정렬: 양 끝이 고정된 12칸, 가운데 10칸을 맞바꿔 순서대로 */
export const TILES = 12;
const MIN_DL = 0.25;
const MIN_NEIGHBOR_DE = 3;

/** OKLab에서 두 색 사이를 같은 간격으로 나눈 12칸 */
export function gradientTiles(a: RGB, b: RGB, n = TILES): RGB[] {
  const A = rgbToOklab(a);
  const B = rgbToOklab(b);
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return oklabToRgb({ L: A.L + (B.L - A.L) * t, a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t });
  });
}

function ok(a: RGB, b: RGB): boolean {
  if (Math.abs(rgbToOklab(a).L - rgbToOklab(b).L) < MIN_DL) return false;
  const t = gradientTiles(a, b);
  for (let i = 1; i < t.length; i++) if (deltaE2000(t[i - 1], t[i]) < MIN_NEIGHBOR_DE) return false;
  return true;
}

/** 끝 색 두 개 (OKLCH 무작위). 조건(밝기 차, 이웃 칸 색차)을 만족할 때까지 같은 난수열로 다시 뽑는다 */
export function gradientEnds(rand: () => number): [RGB, RGB] {
  for (let tries = 0; ; tries++) {
    const spread = tries < 200 ? 0.3 : 0.5;
    const L1 = 0.3 + rand() * (0.6 - spread / 2);
    const L2 = Math.min(0.92, L1 + spread + rand() * 0.25);
    const dark = oklchToRgb(L1, 0.04 + rand() * 0.12, rand() * 360);
    const light = oklchToRgb(L2, 0.04 + rand() * 0.12, rand() * 360);
    const pair: [RGB, RGB] = rand() < 0.5 ? [dark, light] : [light, dark];
    if (ok(pair[0], pair[1])) return pair;
  }
}

/** 양 끝(0, n−1)은 그대로, 가운데를 섞되 제자리에 남는 칸은 2개 이하 */
export function shuffleMiddle(rand: () => number, n = TILES): number[] {
  for (;;) {
    const mid = Array.from({ length: n - 2 }, (_, i) => i + 1);
    for (let i = mid.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [mid[i], mid[j]] = [mid[j], mid[i]];
    }
    if (mid.filter((v, k) => v === k + 1).length <= 2) return [0, ...mid, n - 1];
  }
}

export function isSolved(order: number[]): boolean {
  return order.every((v, i) => v === i);
}

/** 두 칸 맞바꾸기만으로 정렬하는 최소 횟수 = 칸 수 − 순환 수 */
export function minSwaps(order: number[]): number {
  const seen = new Array(order.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < order.length; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = order[j]) seen[j] = true;
  }
  return order.length - cycles;
}
