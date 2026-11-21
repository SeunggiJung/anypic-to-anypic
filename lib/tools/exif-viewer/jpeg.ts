import { parseTiff, type ParsedTiff } from "./tiff";
import type { MetaBlock, MetaKind, StripResult } from "./types";
import { StripError } from "./types";
import { orientationTiff } from "./build";
import { injectExif } from "../../converters/exif";

/**
 * JPEG 세그먼트 단위 읽기·지우기.
 * 이미지 데이터(양자화표·허프만표·SOF·SOS와 그 뒤의 압축 데이터)는 바이트 그대로 두고
 * APPn·COM 세그먼트와 EOI 뒤 꼬리 데이터만 골라 빼므로 다시 압축(재인코딩)하지 않는다.
 */

export interface JpegPart {
  /** 마커 바이트(0xE1 등). 압축 데이터 구간은 -1, EOI 뒤 꼬리는 -2 */
  marker: number;
  start: number;
  end: number;
}

export interface JpegLayout {
  parts: JpegPart[];
  /** EOI까지 정상적으로 읽었는가 */
  complete: boolean;
}

const EXIF_ID = [0x45, 0x78, 0x69, 0x66, 0, 0]; // "Exif\0\0"

function hasPrefix(b: Uint8Array, at: number, ascii: string | number[]): boolean {
  const sig = typeof ascii === "string" ? Array.from(ascii, (c) => c.charCodeAt(0)) : ascii;
  if (at + sig.length > b.length) return false;
  for (let i = 0; i < sig.length; i++) if (b[at + i] !== sig[i]) return false;
  return true;
}

export function isJpeg(b: Uint8Array): boolean {
  return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

/** SOI 다음부터 EOI까지 세그먼트와 압축 데이터 구간을 나눈다. */
export function layoutJpeg(b: Uint8Array): JpegLayout {
  const parts: JpegPart[] = [];
  const len = b.length;
  if (!isJpeg(b)) return { parts, complete: false };
  parts.push({ marker: 0xd8, start: 0, end: 2 });
  let i = 2;
  while (i + 1 < len) {
    if (b[i] !== 0xff) return { parts, complete: false };
    // 마커 앞의 채움 바이트(0xFF 반복)는 건너뛴다
    let m = i;
    while (m + 1 < len && b[m + 1] === 0xff) m++;
    if (m + 1 >= len) return { parts, complete: false };
    const marker = b[m + 1];
    if (marker === 0xd9) {
      parts.push({ marker, start: i, end: m + 2 });
      if (m + 2 < len) parts.push({ marker: -2, start: m + 2, end: len });
      return { parts, complete: true };
    }
    // 길이가 없는 단독 마커 (RSTn, TEM)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push({ marker, start: i, end: m + 2 });
      i = m + 2;
      continue;
    }
    if (m + 4 > len) return { parts, complete: false };
    const segLen = (b[m + 2] << 8) | b[m + 3];
    const end = m + 2 + segLen;
    if (segLen < 2 || end > len) return { parts, complete: false };
    parts.push({ marker, start: i, end });
    i = end;
    if (marker === 0xda) {
      // SOS 뒤 압축 데이터: 0xFF00(바이트 채움)과 RSTn이 아닌 0xFF xx가 나올 때까지
      let j = i;
      while (j + 1 < len) {
        if (b[j] === 0xff) {
          const n = b[j + 1];
          if (n === 0x00 || (n >= 0xd0 && n <= 0xd7)) {
            j += 2;
            continue;
          }
          if (n === 0xff) {
            j++;
            continue;
          }
          break;
        }
        j++;
      }
      if (j + 1 >= len) {
        parts.push({ marker: -1, start: i, end: len });
        return { parts, complete: false };
      }
      parts.push({ marker: -1, start: i, end: j });
      i = j;
    }
  }
  return { parts, complete: false };
}

/** 메타데이터 세그먼트인지 판단. 메타데이터가 아니면(이미지 데이터) null */
function classify(b: Uint8Array, p: JpegPart): { kind: MetaKind; detail?: string } | null {
  const { marker } = p;
  const body = p.start + 4;
  if (marker === -2) return { kind: "trailing" };
  if (marker === 0xfe) return { kind: "comment" };
  if (marker < 0xe0 || marker > 0xef) return null;
  const app = `APP${marker - 0xe0}`;
  switch (marker) {
    case 0xe0:
      if (hasPrefix(b, body, "JFIF\0")) return { kind: "jfif", detail: app };
      if (hasPrefix(b, body, "JFXX\0")) return { kind: "thumbnail", detail: app };
      return { kind: "app", detail: app };
    case 0xe1:
      if (hasPrefix(b, body, EXIF_ID)) return { kind: "exif", detail: app };
      if (hasPrefix(b, body, "http://ns.adobe.com/")) return { kind: "xmp", detail: app };
      return { kind: "app", detail: app };
    case 0xe2:
      if (hasPrefix(b, body, "ICC_PROFILE\0")) return { kind: "icc", detail: app };
      if (hasPrefix(b, body, "MPF\0")) return { kind: "mpf", detail: app };
      return { kind: "app", detail: app };
    case 0xed:
      return { kind: "iptc", detail: app };
    case 0xee:
      if (hasPrefix(b, body, "Adobe")) return { kind: "adobe", detail: app };
      return { kind: "app", detail: app };
  }
  return { kind: "app", detail: app };
}

const KEEP: ReadonlySet<MetaKind> = new Set<MetaKind>(["jfif", "icc", "adobe"]);

export function readJpeg(b: Uint8Array): { tiff: ParsedTiff | null; blocks: MetaBlock[]; damaged: boolean } {
  const { parts, complete } = layoutJpeg(b);
  const blocks: MetaBlock[] = [];
  let tiff: ParsedTiff | null = null;
  for (const p of parts) {
    const c = classify(b, p);
    if (!c) continue;
    blocks.push({ kind: c.kind, detail: c.detail, bytes: p.end - p.start, removable: !KEEP.has(c.kind) });
    if (c.kind === "exif" && !tiff) tiff = parseTiff(b.subarray(p.start + 10, p.end));
  }
  return { tiff, blocks, damaged: !complete };
}

/** APP1 Exif 세그먼트로 감싼다 (마커 + 길이 + "Exif\0\0" + TIFF) */
export function exifApp1(tiff: Uint8Array): Uint8Array {
  const len = 2 + 6 + tiff.length;
  const seg = new Uint8Array(2 + len);
  seg.set([0xff, 0xe1, len >> 8, len & 0xff, ...EXIF_ID], 0);
  seg.set(tiff, 10);
  return seg;
}

export function stripJpeg(b: Uint8Array, keepOrientation: number | null): StripResult {
  const { parts, complete } = layoutJpeg(b);
  // EOI까지 읽지 못한 파일은 어디까지가 이미지인지 확신할 수 없어 손대지 않는다
  if (!complete) throw new StripError("damaged");

  const removed: MetaBlock[] = [];
  const kept: JpegPart[] = [];
  for (const p of parts) {
    const c = classify(b, p);
    if (c && !KEEP.has(c.kind)) removed.push({ kind: c.kind, detail: c.detail, bytes: p.end - p.start, removable: true });
    else kept.push(p);
  }

  let size = 0;
  for (const p of kept) size += p.end - p.start;
  let out: Uint8Array = new Uint8Array(size);
  let o = 0;
  for (const p of kept) {
    out.set(b.subarray(p.start, p.end), o);
    o += p.end - p.start;
  }
  // 방향 EXIF는 기존 변환기와 같은 규칙으로 SOI 뒤(JFIF APP0가 있으면 그 뒤)에 끼운다
  const insert = keepOrientation ? exifApp1(orientationTiff(keepOrientation)) : null;
  if (insert) out = injectExif(out, insert);
  return { bytes: out, removed, keptOrientation: insert ? keepOrientation : null };
}

/** APPn·COM·꼬리를 뺀 나머지(실제 이미지 데이터)를 이어 붙인다. 지우기 전후 비교용 */
export function jpegImageData(b: Uint8Array): Uint8Array {
  const { parts } = layoutJpeg(b);
  const keep = parts.filter((p) => !classify(b, p));
  const out = new Uint8Array(keep.reduce((s, p) => s + p.end - p.start, 0));
  let o = 0;
  for (const p of keep) {
    out.set(b.subarray(p.start, p.end), o);
    o += p.end - p.start;
  }
  return out;
}
