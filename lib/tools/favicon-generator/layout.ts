/**
 * 원본을 정사각형 아이콘 캔버스 안에 어디에, 어떤 크기로 그릴지 계산한다 (순수 함수).
 */

export type IconFit = "contain" | "cover";

export interface IconLayoutOptions {
  fit: IconFit;
  /** 한 변 기준 바깥 여백 비율(%) — 각 변에 이만큼 빈 공간이 생긴다. 0~40 */
  padding: number;
  /** 도트 모드: 키울 때는 정수배로만 키워 픽셀 크기가 고르게 보이게 한다 */
  pixelArt: boolean;
}

export interface Placement {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export const MAX_PADDING = 40;

export function clampPadding(p: number): number {
  if (!Number.isFinite(p)) return 0;
  return Math.min(MAX_PADDING, Math.max(0, p));
}

export function computePlacement(srcW: number, srcH: number, size: number, opts: IconLayoutOptions): Placement {
  if (!(srcW > 0 && srcH > 0 && size > 0)) throw new Error("크기가 올바르지 않습니다");
  const pad = Math.round((size * clampPadding(opts.padding)) / 100);
  const box = Math.max(1, size - pad * 2);

  let scale = opts.fit === "cover" ? Math.max(box / srcW, box / srcH) : Math.min(box / srcW, box / srcH);
  // 도트 모드에서 확대할 때는 1, 2, 3…배로만 (contain에서 넘치지 않게 내림, cover에서는 빈틈 없게 올림)
  if (opts.pixelArt && scale >= 1) scale = opts.fit === "cover" ? Math.ceil(scale) : Math.floor(scale);

  const dw = Math.max(1, Math.round(srcW * scale));
  const dh = Math.max(1, Math.round(srcH * scale));
  // cover는 패딩 상자 안에서 넘치는 부분을 잘라내므로 상자 기준 중앙 정렬, 잘라내기는 그리는 쪽에서 처리
  const dx = Math.round((size - dw) / 2);
  const dy = Math.round((size - dh) / 2);
  return { dx, dy, dw, dh };
}

/** cover일 때 그림이 패딩 상자를 넘지 않도록 잘라낼 영역(캔버스 좌표) */
export function clipBox(size: number, padding: number): Placement {
  const pad = Math.round((size * clampPadding(padding)) / 100);
  const box = Math.max(1, size - pad * 2);
  return { dx: pad, dy: pad, dw: box, dh: box };
}
