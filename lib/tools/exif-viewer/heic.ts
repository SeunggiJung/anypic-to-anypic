import { isTiffHeader, parseTiff, type ParsedTiff } from "./tiff";
import type { MetaBlock } from "./types";

/**
 * HEIC/HEIF(ISO BMFF)에서 EXIF를 찾아 읽는다 (읽기 전용).
 * meta 상자 → iinf에서 종류가 'Exif'인 항목 번호를 찾고 → iloc에서 그 항목의 파일 위치를 찾는다.
 * HEIC의 메타데이터를 안전하게 빼려면 상자 위치표(iloc)를 모두 다시 계산해야 해서, 지우기는 지원하지 않는다.
 */

interface Box {
  type: string;
  start: number;
  /** 헤더 다음 */
  body: number;
  end: number;
}

function boxes(b: Uint8Array, start: number, end: number): Box[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out: Box[] = [];
  let i = start;
  while (i + 8 <= end) {
    let size = v.getUint32(i);
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    let header = 8;
    if (size === 1) {
      if (i + 16 > end) break;
      size = v.getUint32(i + 8) * 2 ** 32 + v.getUint32(i + 12);
      header = 16;
    } else if (size === 0) {
      size = end - i;
    }
    if (size < header || i + size > end) break;
    out.push({ type, start: i, body: i + header, end: i + size });
    i += size;
  }
  return out;
}

function readUint(v: DataView, at: number, size: number): number {
  if (size === 0) return 0;
  if (size === 2) return v.getUint16(at);
  if (size === 4) return v.getUint32(at);
  if (size === 8) return v.getUint32(at) * 2 ** 32 + v.getUint32(at + 4);
  throw new RangeError("size");
}

export function isHeif(b: Uint8Array): boolean {
  return b.length >= 12 && String.fromCharCode(b[4], b[5], b[6], b[7]) === "ftyp";
}

export function readHeic(b: Uint8Array): { tiff: ParsedTiff | null; blocks: MetaBlock[]; damaged: boolean } {
  const blocks: MetaBlock[] = [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    const meta = boxes(b, 0, b.length).find((x) => x.type === "meta");
    if (!meta) return { tiff: null, blocks, damaged: false };
    const children = boxes(b, meta.body + 4, meta.end); // meta는 version/flags 4바이트가 있는 FullBox

    // iinf: 항목 번호 → 종류
    const itemTypes = new Map<number, string>();
    const iinf = children.find((x) => x.type === "iinf");
    if (iinf) {
      const ver = b[iinf.body];
      const first = iinf.body + 4 + (ver === 0 ? 2 : 4);
      for (const infe of boxes(b, first, iinf.end)) {
        if (infe.type !== "infe") continue;
        const iv = b[infe.body];
        if (iv < 2) continue;
        let p = infe.body + 4;
        const id = iv === 2 ? v.getUint16(p) : v.getUint32(p);
        p += iv === 2 ? 2 : 4;
        p += 2; // item_protection_index
        const type = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
        let detail = type;
        if (type === "mime") {
          // item_name(NUL로 끝남, 빈 문자열일 수 있음) 다음이 content_type (예: application/rdf+xml = XMP)
          let k = p + 4;
          while (k < infe.end && b[k] !== 0) k++;
          let ct = "";
          for (k++; k < infe.end && b[k] !== 0; k++) ct += String.fromCharCode(b[k]);
          detail = ct;
        }
        itemTypes.set(id, detail);
      }
    }

    // iloc: 항목 번호 → (파일 오프셋, 길이)
    const locs = new Map<number, { offset: number; length: number }>();
    const iloc = children.find((x) => x.type === "iloc");
    if (iloc) {
      const ver = b[iloc.body];
      let p = iloc.body + 4;
      const offsetSize = b[p] >> 4;
      const lengthSize = b[p] & 15;
      const baseSize = b[p + 1] >> 4;
      const indexSize = ver === 1 || ver === 2 ? b[p + 1] & 15 : 0;
      p += 2;
      const count = ver < 2 ? v.getUint16(p) : v.getUint32(p);
      p += ver < 2 ? 2 : 4;
      for (let n = 0; n < count && p < iloc.end; n++) {
        const id = ver < 2 ? v.getUint16(p) : v.getUint32(p);
        p += ver < 2 ? 2 : 4;
        let method = 0;
        if (ver === 1 || ver === 2) {
          method = v.getUint16(p) & 15;
          p += 2;
        }
        p += 2; // data_reference_index
        const base = readUint(v, p, baseSize);
        p += baseSize;
        const extents = v.getUint16(p);
        p += 2;
        let offset = -1;
        let length = 0;
        for (let e = 0; e < extents; e++) {
          p += indexSize;
          const eo = readUint(v, p, offsetSize);
          p += offsetSize;
          const el = readUint(v, p, lengthSize);
          p += lengthSize;
          if (e === 0) offset = base + eo;
          length += el;
        }
        // 파일 안 위치(construction_method 0)이고 조각이 하나인 경우만 읽는다
        if (method === 0 && extents === 1) locs.set(id, { offset, length });
      }
    }

    let tiff: ParsedTiff | null = null;
    for (const [id, type] of itemTypes) {
      const loc = locs.get(id);
      if (type === "Exif") {
        blocks.push({ kind: "exif", detail: "HEIF Exif item", bytes: loc?.length ?? 0, removable: true });
        if (!tiff && loc && loc.offset + loc.length <= b.length && loc.length > 4) {
          // 항목 데이터: 4바이트(TIFF 헤더까지 거리) + 보통 "Exif\0\0" + TIFF
          const skip = v.getUint32(loc.offset);
          const at = loc.offset + 4 + skip;
          if (at < loc.offset + loc.length && isTiffHeader(b, at)) {
            tiff = parseTiff(b.subarray(at, loc.offset + loc.length));
          }
        }
      } else if (type === "application/rdf+xml") {
        blocks.push({ kind: "xmp", detail: "HEIF XMP item", bytes: loc?.length ?? 0, removable: true });
      }
    }
    return { tiff, blocks, damaged: false };
  } catch {
    return { tiff: null, blocks, damaged: true };
  }
}
