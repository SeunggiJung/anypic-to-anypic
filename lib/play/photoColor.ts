import type { RGB } from "./color";

/** 사진 속 색 찾기: 하루 사진 1장, 찾을 색 3개 */
export const PHOTO_TARGETS = 3;

/** (x, y) 주변 (2r+1)² 픽셀 평균색. RGBA 배열, 그림 밖은 빼고 평균 */
export function meanAt(data: Uint8ClampedArray, w: number, h: number, x: number, y: number, r = 2): RGB {
  let n = 0;
  let R = 0;
  let G = 0;
  let B = 0;
  for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++)
    for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
      const i = (yy * w + xx) * 4;
      R += data[i];
      G += data[i + 1];
      B += data[i + 2];
      n++;
    }
  return { r: Math.round(R / n), g: Math.round(G / n), b: Math.round(B / n) };
}
