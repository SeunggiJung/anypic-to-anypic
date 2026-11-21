/**
 * 도구 페이지 공용 브라우저 도우미: 파일 → 픽셀 데이터, 픽셀 데이터 → PNG.
 * 모든 처리는 브라우저 안에서만 한다 (네트워크 전송 없음).
 * (sprite-sheet 도구도 이 파일을 쓴다)
 */
import { detectFormatFromFile } from "@/lib/detectFormat";
import type { FormatId } from "@/lib/formats";
import { MAX_FILE_SIZE_MB } from "@/lib/site";

export interface RGBAImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** 이 도구들이 받는 입력: 픽셀이 그대로 보존되는 형식만 (JPG처럼 손실 압축은 도트가 번져 있어 제외) */
export const PIXEL_INPUTS: FormatId[] = ["png", "gif", "webp", "bmp"];
export const PIXEL_ACCEPT = "image/png,image/gif,image/webp,image/bmp,.png,.gif,.webp,.bmp";

/** 읽을 수 있는 원본 한 변·전체 픽셀 상한 */
const MAX_INPUT_SIDE = 16384;
const MAX_INPUT_PIXELS = 64 * 1024 * 1024;

export type DecodeErrorCode = "format" | "tooLarge" | "decode";

export class DecodeError extends Error {
  constructor(public code: DecodeErrorCode) {
    super(code);
  }
}

export async function decodeToRGBA(file: File, accept: FormatId[] = PIXEL_INPUTS): Promise<RGBAImage> {
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) throw new DecodeError("tooLarge");
  const fmt = await detectFormatFromFile(file);
  if (!fmt || !accept.includes(fmt)) throw new DecodeError("format");
  let bmp: ImageBitmap;
  try {
    // 색 공간 변환·알파 곱셈을 끄면 원본 RGB 값에 가장 가깝게 읽힌다
    bmp = await createImageBitmap(file, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  } catch {
    throw new DecodeError("decode");
  }
  const { width, height } = bmp;
  if (width > MAX_INPUT_SIDE || height > MAX_INPUT_SIDE || width * height > MAX_INPUT_PIXELS) {
    bmp.close();
    throw new DecodeError("tooLarge");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new DecodeError("tooLarge");
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const id = ctx.getImageData(0, 0, width, height);
  return { width, height, data: id.data };
}

export async function encodePng(img: RGBAImage): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new DecodeError("tooLarge");
  const data = new Uint8ClampedArray(img.data.length);
  data.set(img.data);
  ctx.putImageData(new ImageData(data, img.width, img.height), 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new DecodeError("tooLarge"))), "image/png");
  });
}

/** 파일 이름에서 확장자를 뺀 부분 (빈 이름이면 "image") */
export function stem(name: string): string {
  const s = name.replace(/\.[^.]+$/, "").trim();
  return s || "image";
}
