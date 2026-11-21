import { convertFile } from "@/lib/convertClient";
import { DEFAULT_OPTIONS } from "@/lib/converters/types";
import { detectFormatFromFile } from "@/lib/detectFormat";
import { clipBox, computePlacement, type IconFit } from "@/lib/tools/favicon-generator/layout";

/** 디코딩한 원본. 모든 처리는 이 브라우저 안에서만 한다(서버 전송 없음). */
export interface DecodedSource {
  image: CanvasImageSource;
  width: number;
  height: number;
  /** 입력이 SVG였으면 원문 (icon.svg로 그대로 넣는다) */
  svgText: string | null;
  /** 정사각형인지 등 안내에 쓰는 원본 크기 */
  naturalWidth: number;
  naturalHeight: number;
}

/** SVG는 아이콘 최대 크기(512)보다 넉넉하게 1024px 기준으로 그린다 */
const SVG_RASTER = 1024;

async function decodeSvg(file: File): Promise<DecodedSource> {
  const text = await file.text();
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = doc.documentElement;
  if (root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) throw new Error("decode");

  const num = (v: string | null) => (v && !/%|em|ex/i.test(v) ? parseFloat(v) : NaN);
  const vb = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const hasVb = !!vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0;
  const w0 = num(root.getAttribute("width"));
  const h0 = num(root.getAttribute("height"));
  const ratio = w0 > 0 && h0 > 0 ? h0 / w0 : hasVb ? vb[3] / vb[2] : 1;
  const w = ratio <= 1 ? SVG_RASTER : Math.round(SVG_RASTER / ratio);
  const h = ratio <= 1 ? Math.round(SVG_RASTER * ratio) : SVG_RASTER;
  if (!hasVb && w0 > 0 && h0 > 0) root.setAttribute("viewBox", `0 0 ${w0} ${h0}`);
  root.setAttribute("width", String(w));
  root.setAttribute("height", String(h));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
    return {
      image: canvas,
      width: w,
      height: h,
      svgText: text,
      naturalWidth: w0 > 0 ? Math.round(w0) : w,
      naturalHeight: h0 > 0 ? Math.round(h0) : h,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 파일을 그릴 수 있는 원본으로 푼다. HEIC·TIFF 등은 사이트의 기존 변환 경로(convertFile)로 PNG로 바꾼 뒤 읽는다. */
export async function decodeSource(file: File): Promise<DecodedSource> {
  const format = await detectFormatFromFile(file);
  if (format === "svg") return decodeSvg(file);

  let bitmap: ImageBitmap | null = null;
  if (format && format !== "heic" && format !== "tiff") {
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      bitmap = null;
    }
  }
  if (!bitmap) {
    if (!format) throw new Error("decode");
    const { blob } = await convertFile(file, format, { ...DEFAULT_OPTIONS, output: "png" });
    bitmap = await createImageBitmap(blob);
  }
  return {
    image: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    svgText: null,
    naturalWidth: bitmap.width,
    naturalHeight: bitmap.height,
  };
}

export interface RenderOptions {
  fit: IconFit;
  padding: number;
  pixelArt: boolean;
  /** null이면 투명 */
  background: string | null;
}

/** 큰 폭으로 줄일 때는 절반씩 줄여 가며 그려 계단 현상을 줄인다 (도트 모드는 한 번에) */
function stepDown(src: DecodedSource, targetW: number, targetH: number, smooth: boolean): CanvasImageSource {
  let current: CanvasImageSource = src.image;
  let cw = src.width;
  let ch = src.height;
  while (smooth && cw / 2 >= targetW && ch / 2 >= targetH) {
    const nw = Math.ceil(cw / 2);
    const nh = Math.ceil(ch / 2);
    const c = document.createElement("canvas");
    c.width = nw;
    c.height = nh;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, nw, nh);
    current = c;
    cw = nw;
    ch = nh;
  }
  return current;
}

export function renderIcon(src: DecodedSource, size: number, opts: RenderOptions): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, size, size);
  }
  const p = computePlacement(src.width, src.height, size, opts);
  const smooth = !opts.pixelArt;
  const image = stepDown(src, p.dw, p.dh, smooth);
  ctx.save();
  if (opts.fit === "cover") {
    const clip = clipBox(size, opts.padding);
    ctx.beginPath();
    ctx.rect(clip.dx, clip.dy, clip.dw, clip.dh);
    ctx.clip();
  }
  ctx.imageSmoothingEnabled = smooth;
  if (smooth) ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, p.dx, p.dy, p.dw, p.dh);
  ctx.restore();
  return canvas;
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/png"),
  );
}
