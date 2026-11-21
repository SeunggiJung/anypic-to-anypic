import { orientationTiff } from "./build";
import { isTiffHeader, parseTiff, type ParsedTiff } from "./tiff";
import { StripError, type MetaBlock, type StripResult } from "./types";

/**
 * WebP(RIFF) 청크 단위 읽기·지우기. 압축 데이터(VP8/VP8L/ALPH/ANMF)는 그대로 두고
 * EXIF·XMP 청크를 빼고, VP8X 헤더의 EXIF·XMP 표시 비트와 RIFF 전체 길이를 고친다.
 */

interface Chunk {
  id: string;
  start: number;
  end: number; // 패딩 포함
  dataStart: number;
  dataEnd: number;
}

const FLAG_EXIF = 0x08;
const FLAG_XMP = 0x04;

export function isWebp(b: Uint8Array): boolean {
  const s = (a: number, e: number) => String.fromCharCode(...b.subarray(a, e));
  return b.length >= 12 && s(0, 4) === "RIFF" && s(8, 12) === "WEBP";
}

function chunks(b: Uint8Array): { list: Chunk[]; complete: boolean } {
  const list: Chunk[] = [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const riffEnd = Math.min(b.length, 8 + v.getUint32(4, true));
  let i = 12;
  while (i + 8 <= riffEnd) {
    const id = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
    const size = v.getUint32(i + 4, true);
    const dataEnd = i + 8 + size;
    if (dataEnd > riffEnd) return { list, complete: false };
    const end = Math.min(riffEnd, dataEnd + (size & 1));
    list.push({ id, start: i, end, dataStart: i + 8, dataEnd });
    i = end;
  }
  return { list, complete: i === riffEnd };
}

/** EXIF 청크 안의 TIFF 시작점. 일부 프로그램은 앞에 "Exif\0\0"를 붙인다. */
function tiffStart(b: Uint8Array, c: Chunk): number {
  if (isTiffHeader(b, c.dataStart)) return c.dataStart;
  if (isTiffHeader(b, c.dataStart + 6)) return c.dataStart + 6;
  return -1;
}

export function readWebp(b: Uint8Array): { tiff: ParsedTiff | null; blocks: MetaBlock[]; damaged: boolean } {
  const { list, complete } = chunks(b);
  const blocks: MetaBlock[] = [];
  let tiff: ParsedTiff | null = null;
  for (const c of list) {
    const bytes = c.end - c.start;
    if (c.id === "EXIF") {
      blocks.push({ kind: "exif", detail: "EXIF", bytes, removable: true });
      const at = tiffStart(b, c);
      if (!tiff && at >= 0) tiff = parseTiff(b.subarray(at, c.dataEnd));
    } else if (c.id === "XMP ") {
      blocks.push({ kind: "xmp", detail: "XMP", bytes, removable: true });
    } else if (c.id === "ICCP") {
      blocks.push({ kind: "icc", detail: "ICCP", bytes, removable: false });
    }
  }
  return { tiff, blocks, damaged: !complete };
}

export function stripWebp(b: Uint8Array, keepOrientation: number | null): StripResult {
  const { list, complete } = chunks(b);
  if (!complete) throw new StripError("damaged");
  const removed: MetaBlock[] = [];
  const pieces: Uint8Array[] = [];
  let vp8x: Uint8Array | null = null;
  for (const c of list) {
    if (c.id === "EXIF" || c.id === "XMP ") {
      removed.push({ kind: c.id === "EXIF" ? "exif" : "xmp", detail: c.id.trim(), bytes: c.end - c.start, removable: true });
      continue;
    }
    const piece = b.slice(c.start, c.end);
    if (c.id === "VP8X") vp8x = piece;
    pieces.push(piece);
  }
  // 방향 EXIF는 VP8X 확장 헤더가 있을 때만 넣을 수 있다 (EXIF가 있던 파일엔 항상 있다)
  const keep = keepOrientation && vp8x ? keepOrientation : null;
  if (vp8x) {
    vp8x[8] &= ~(FLAG_EXIF | FLAG_XMP);
    if (keep) vp8x[8] |= FLAG_EXIF;
  }
  if (keep) {
    // 명세상 EXIF 청크는 이미지 데이터 뒤에 둔다
    const tiff = orientationTiff(keep);
    const chunk = new Uint8Array(8 + tiff.length);
    chunk.set([0x45, 0x58, 0x49, 0x46], 0); // "EXIF"
    new DataView(chunk.buffer).setUint32(4, tiff.length, true);
    chunk.set(tiff, 8);
    pieces.push(chunk);
  }
  const total = 12 + pieces.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  out.set(b.subarray(0, 12), 0);
  new DataView(out.buffer).setUint32(4, total - 8, true);
  let o = 12;
  for (const p of pieces) {
    out.set(p, o);
    o += p.length;
  }
  return { bytes: out, removed, keptOrientation: keep };
}

/** EXIF·XMP·VP8X(표시 비트가 바뀜)를 뺀 나머지 청크. 지우기 전후 비교용 */
export function webpImageData(b: Uint8Array): Uint8Array {
  const { list } = chunks(b);
  const keep = list.filter((c) => c.id !== "EXIF" && c.id !== "XMP " && c.id !== "VP8X");
  const out = new Uint8Array(keep.reduce((s, c) => s + c.end - c.start, 0));
  let o = 0;
  for (const c of keep) {
    out.set(b.subarray(c.start, c.end), o);
    o += c.end - c.start;
  }
  return out;
}
