import { crc32, orientationTiff } from "./build";
import { parseTiff, type ParsedTiff } from "./tiff";
import { StripError, type MetaBlock, type MetaKind, type StripResult } from "./types";

/**
 * PNG 청크 단위 읽기·지우기. 픽셀이 담긴 IDAT와 색 관련 청크(iCCP, sRGB, gAMA 등)는 그대로 두고
 * eXIf(EXIF), tEXt·zTXt·iTXt(텍스트·XMP), tIME(수정 시각)만 뺀다. 남는 청크의 CRC는 바뀌지 않는다.
 */

const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

interface Chunk {
  type: string;
  start: number;
  end: number;
  dataStart: number;
  dataEnd: number;
}

export function isPng(b: Uint8Array): boolean {
  return SIG.every((v, i) => b[i] === v);
}

function chunks(b: Uint8Array): { list: Chunk[]; complete: boolean } {
  const list: Chunk[] = [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = 8;
  while (i + 12 <= b.length) {
    const len = v.getUint32(i);
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    const end = i + 12 + len;
    if (end > b.length) return { list, complete: false };
    list.push({ type, start: i, end, dataStart: i + 8, dataEnd: i + 8 + len });
    i = end;
    if (type === "IEND") return { list, complete: true };
  }
  return { list, complete: false };
}

/** 텍스트 청크의 키워드 (첫 NUL 앞) */
function keyword(b: Uint8Array, c: Chunk): string {
  let s = "";
  for (let i = c.dataStart; i < Math.min(c.dataEnd, c.dataStart + 80); i++) {
    if (b[i] === 0) break;
    s += String.fromCharCode(b[i]);
  }
  return s;
}

function classify(b: Uint8Array, c: Chunk): { kind: MetaKind; detail?: string } | null {
  switch (c.type) {
    case "eXIf":
      return { kind: "exif", detail: "eXIf" };
    case "tIME":
      return { kind: "time", detail: "tIME" };
    case "iCCP":
      return { kind: "icc", detail: "iCCP" };
    case "tEXt":
    case "zTXt":
    case "iTXt": {
      const k = keyword(b, c);
      if (k === "XML:com.adobe.xmp") return { kind: "xmp", detail: `${c.type} ${k}` };
      if (/^Raw profile type (exif|APP1)$/i.test(k)) return { kind: "exif", detail: `${c.type} ${k}` };
      if (/^Raw profile type iptc$/i.test(k)) return { kind: "iptc", detail: `${c.type} ${k}` };
      return { kind: "text", detail: `${c.type} ${k}` };
    }
  }
  return null;
}

export function readPng(b: Uint8Array): { tiff: ParsedTiff | null; blocks: MetaBlock[]; damaged: boolean } {
  const { list, complete } = chunks(b);
  const blocks: MetaBlock[] = [];
  let tiff: ParsedTiff | null = null;
  for (const c of list) {
    const k = classify(b, c);
    if (!k) continue;
    blocks.push({ kind: k.kind, detail: k.detail, bytes: c.end - c.start, removable: k.kind !== "icc" });
    if (c.type === "eXIf" && !tiff) tiff = parseTiff(b.subarray(c.dataStart, c.dataEnd));
  }
  return { tiff, blocks, damaged: !complete };
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

export function stripPng(b: Uint8Array, keepOrientation: number | null): StripResult {
  const { list, complete } = chunks(b);
  if (!complete) throw new StripError("damaged");
  const removed: MetaBlock[] = [];
  const pieces: Uint8Array[] = [b.subarray(0, 8)];
  for (const c of list) {
    const k = classify(b, c);
    if (k && k.kind !== "icc") {
      removed.push({ kind: k.kind, detail: k.detail, bytes: c.end - c.start, removable: true });
      continue;
    }
    pieces.push(b.subarray(c.start, c.end));
    // eXIf는 IDAT보다 앞에 있어야 하므로 IHDR 바로 뒤에 둔다
    if (c.type === "IHDR" && keepOrientation) pieces.push(makeChunk("eXIf", orientationTiff(keepOrientation)));
  }
  const out = new Uint8Array(pieces.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of pieces) {
    out.set(p, o);
    o += p.length;
  }
  return { bytes: out, removed, keptOrientation: keepOrientation || null };
}

/** 메타데이터 청크를 뺀 나머지(IHDR, PLTE, IDAT…)를 이어 붙인다. 지우기 전후 비교용 */
export function pngImageData(b: Uint8Array): Uint8Array {
  const { list } = chunks(b);
  const keep = list.filter((c) => !classify(b, c) || c.type === "iCCP");
  const out = new Uint8Array(keep.reduce((s, c) => s + c.end - c.start, 0));
  let o = 0;
  for (const c of keep) {
    out.set(b.subarray(c.start, c.end), o);
    o += c.end - c.start;
  }
  return out;
}
