"use client";

import { convertFile } from "@/lib/convertClient";
import { DEFAULT_OPTIONS } from "@/lib/converters/types";
import { SNIFF_BYTES, detectFormat } from "@/lib/detectFormat";
import type { Encoder } from "@/lib/tools/compress-to-size/search";

/**
 * 브라우저 쪽 디코딩·인코딩. 모든 처리는 이 탭 안에서만 일어난다(네트워크 사용 없음).
 * - 브라우저가 바로 못 여는 형식(HEIC·TIFF·SVG)은 사이트 공용 변환기로 먼저 PNG로 풀어 읽는다.
 * - 인코딩은 <canvas>.toBlob(JPEG/WebP, 품질 0~1)
 */

export type OutFormat = "jpg" | "webp";

export const MIME: Record<OutFormat, string> = { jpg: "image/jpeg", webp: "image/webp" };

export type ToolErrorCode = "unknownFormat" | "decode" | "encode";

export class ToolError extends Error {
  constructor(public code: ToolErrorCode) {
    super(code);
    this.name = "ToolError";
  }
}

export async function loadImage(file: File): Promise<ImageBitmap> {
  const head = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
  const format = detectFormat(head);
  if (!format) throw new ToolError("unknownFormat");

  let source: Blob = file;
  if (format === "heic" || format === "tiff" || format === "svg") {
    try {
      source = (await convertFile(file, format, { ...DEFAULT_OPTIONS, output: "png" })).blob;
    } catch {
      throw new ToolError("decode");
    }
  }
  try {
    // 기본값(imageOrientation: "from-image")으로 EXIF 회전이 적용된다
    return await createImageBitmap(source);
  } catch {
    throw new ToolError("decode");
  }
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

function ctx2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ToolError("decode");
  return ctx;
}

/** 크게 줄일 때는 절반씩 단계적으로 그려 계단 현상을 막는다 (JPG는 흰 배경 먼저) */
function drawAt(bitmap: ImageBitmap, width: number, height: number, format: OutFormat): HTMLCanvasElement {
  let current: CanvasImageSource = bitmap;
  let cw = bitmap.width;
  let ch = bitmap.height;
  while (cw / 2 >= width && ch / 2 >= height) {
    const nw = Math.ceil(cw / 2);
    const nh = Math.ceil(ch / 2);
    const step = makeCanvas(nw, nh);
    const sctx = ctx2d(step);
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(current, 0, 0, nw, nh);
    current = step;
    cw = nw;
    ch = nh;
  }
  const canvas = makeCanvas(width, height);
  const ctx = ctx2d(canvas);
  if (format === "jpg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(current, 0, 0, width, height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ToolError("encode"))), type, quality),
  );
}

export interface EncodedBlob {
  size: number;
  blob: Blob;
}

/**
 * 탐색 함수에 넣을 인코더. 같은 크기로 품질만 바꿔 여러 번 저장하므로 그려 둔 캔버스를 재사용한다.
 * 다 쓰면 dispose()로 캔버스 메모리를 돌려준다.
 */
export function canvasEncoder(bitmap: ImageBitmap, format: OutFormat): { encode: Encoder<EncodedBlob>; dispose: () => void } {
  let cache: { width: number; height: number; canvas: HTMLCanvasElement } | null = null;
  const mime = MIME[format];
  const release = () => {
    if (cache) {
      cache.canvas.width = 0;
      cache.canvas.height = 0;
      cache = null;
    }
  };
  return {
    async encode(width, height, quality) {
      if (!cache || cache.width !== width || cache.height !== height) {
        release();
        cache = { width, height, canvas: drawAt(bitmap, width, height, format) };
      }
      const blob = await toBlob(cache.canvas, mime, quality);
      // 지원하지 않는 형식을 요청하면 브라우저가 조용히 PNG를 돌려준다
      if (blob.type !== mime) throw new ToolError("encode");
      return { size: blob.size, blob };
    },
    dispose: release,
  };
}
