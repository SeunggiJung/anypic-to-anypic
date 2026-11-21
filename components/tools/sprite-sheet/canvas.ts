import type { RGBAImage } from "@/lib/tools/sprite-sheet/sheet";

/** 픽셀 데이터를 담은 (화면에 붙이지 않는) 캔버스 */
export function toCanvas(img: RGBAImage): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  if (ctx) {
    const data = new Uint8ClampedArray(img.data.length);
    data.set(img.data);
    ctx.putImageData(new ImageData(data, img.width, img.height), 0, 0);
  }
  return c;
}

/**
 * 미리 보기 배율: 폭 maxW 안에 들어가게. 1 이상이면 정수로 내려 도트가 고르게 보이게 하고,
 * 시트가 커서 줄여야 하면 소수 배율을 쓴다.
 */
export function fitZoom(w: number, h: number, maxW = 720, maxH = 720, maxZoom = 8): number {
  const z = Math.min(maxW / w, maxH / h, maxZoom);
  return z >= 1 ? Math.floor(z) : z;
}

export function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export const CHECKER_STYLE = {
  backgroundColor: "var(--background)",
  backgroundImage:
    "linear-gradient(45deg,rgba(128,128,128,.18) 25%,transparent 25%,transparent 75%,rgba(128,128,128,.18) 75%),linear-gradient(45deg,rgba(128,128,128,.18) 25%,transparent 25%,transparent 75%,rgba(128,128,128,.18) 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0,8px 8px",
} as const;
