/**
 * 작은 TIFF/IFD 파서. EXIF 블록은 TIFF 헤더("II*\0" 또는 "MM\0*")로 시작하는 TIFF 구조다.
 * IFD0 → (0x8769) Exif IFD, (0x8825) GPS IFD, IFD0의 다음 링크 → IFD1(썸네일)을 따라간다.
 * 외부 라이브러리 없이 Uint8Array 위에서만 동작하며, 깨진 파일에서도 예외 대신 읽을 수 있는 만큼만 돌려준다.
 */

export interface Rational {
  num: number;
  den: number;
}

export type TagValue = string | number[] | Rational[] | Uint8Array;

export interface TagEntry {
  tag: number;
  type: number;
  count: number;
  value: TagValue;
}

export type Ifd = Map<number, TagEntry>;

export interface ParsedTiff {
  littleEndian: boolean;
  ifd0: Ifd;
  exif: Ifd;
  gps: Ifd;
  ifd1: Ifd;
  /** IFD1에 들어 있는 미리보기(썸네일) JPEG의 크기(바이트). 없으면 0 */
  thumbnailBytes: number;
}

export const TAG_EXIF_IFD = 0x8769;
export const TAG_GPS_IFD = 0x8825;
export const TAG_INTEROP_IFD = 0xa005;
export const TAG_ORIENTATION = 0x0112;

/** 타입별 한 값의 바이트 수 (1 BYTE, 2 ASCII, 3 SHORT, 4 LONG, 5 RATIONAL, 6 SBYTE, 7 UNDEFINED, 8 SSHORT, 9 SLONG, 10 SRATIONAL, 11 FLOAT, 12 DOUBLE) */
const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

/** 한 IFD에 이 이상 항목이 있으면 깨진 데이터로 본다 */
const MAX_ENTRIES = 1000;
/** 값 하나가 이 이상이면 잘라 읽는다(메이커노트처럼 큰 덩어리 대비) */
const MAX_VALUE_BYTES = 1 << 20;

export function isTiffHeader(b: Uint8Array, at = 0): boolean {
  if (at + 8 > b.length) return false;
  const ii = b[at] === 0x49 && b[at + 1] === 0x49 && b[at + 2] === 0x2a && b[at + 3] === 0x00;
  const mm = b[at] === 0x4d && b[at + 1] === 0x4d && b[at + 2] === 0x00 && b[at + 3] === 0x2a;
  return ii || mm;
}

/** TIFF 바이트(헤더부터)를 읽는다. TIFF가 아니면 null. */
export function parseTiff(tiff: Uint8Array): ParsedTiff | null {
  if (!isTiffHeader(tiff)) return null;
  const little = tiff[0] === 0x49;
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const len = tiff.length;
  const u16 = (o: number) => view.getUint16(o, little);
  const u32 = (o: number) => view.getUint32(o, little);
  const visited = new Set<number>();

  function readValue(type: number, count: number, at: number): TagValue | null {
    const size = TYPE_SIZE[type];
    if (!size) return null;
    const total = size * count;
    if (at < 0 || at + Math.min(total, MAX_VALUE_BYTES) > len) return null;
    const n = Math.min(count, Math.floor(MAX_VALUE_BYTES / size));
    switch (type) {
      case 2: {
        let s = "";
        for (let i = 0; i < n; i++) {
          const c = tiff[at + i];
          if (c === 0) break;
          s += String.fromCharCode(c);
        }
        return decodeLatin1Utf8(s).trim();
      }
      case 1:
      case 7:
        return tiff.slice(at, at + n);
      case 6:
        return Array.from(tiff.subarray(at, at + n), (x) => (x << 24) >> 24);
      case 3:
        return Array.from({ length: n }, (_, i) => u16(at + i * 2));
      case 8:
        return Array.from({ length: n }, (_, i) => view.getInt16(at + i * 2, little));
      case 4:
        return Array.from({ length: n }, (_, i) => u32(at + i * 4));
      case 9:
        return Array.from({ length: n }, (_, i) => view.getInt32(at + i * 4, little));
      case 5:
        return Array.from({ length: n }, (_, i) => ({ num: u32(at + i * 8), den: u32(at + i * 8 + 4) }));
      case 10:
        return Array.from({ length: n }, (_, i) => ({
          num: view.getInt32(at + i * 8, little),
          den: view.getInt32(at + i * 8 + 4, little),
        }));
      case 11:
        return Array.from({ length: n }, (_, i) => view.getFloat32(at + i * 4, little));
      case 12:
        return Array.from({ length: n }, (_, i) => view.getFloat64(at + i * 8, little));
    }
    return null;
  }

  /** IFD 하나를 읽고, 다음 IFD 오프셋(없으면 0)을 함께 돌려준다 */
  function readIfd(offset: number): { ifd: Ifd; next: number } {
    const ifd: Ifd = new Map();
    if (offset < 8 || offset + 2 > len || visited.has(offset)) return { ifd, next: 0 };
    visited.add(offset);
    const count = u16(offset);
    if (count > MAX_ENTRIES) return { ifd, next: 0 };
    for (let i = 0; i < count; i++) {
      const e = offset + 2 + i * 12;
      if (e + 12 > len) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const cnt = u32(e + 4);
      const size = (TYPE_SIZE[type] ?? 0) * cnt;
      const at = size <= 4 ? e + 8 : u32(e + 8);
      const value = readValue(type, cnt, at);
      if (value !== null) ifd.set(tag, { tag, type, count: cnt, value });
    }
    const nextAt = offset + 2 + count * 12;
    const next = nextAt + 4 <= len ? u32(nextAt) : 0;
    return { ifd, next };
  }

  const pointer = (ifd: Ifd, tag: number): number => {
    const v = ifd.get(tag)?.value;
    return Array.isArray(v) && typeof v[0] === "number" ? v[0] : 0;
  };

  const first = readIfd(u32(4));
  const ifd0 = first.ifd;
  const exif = readIfd(pointer(ifd0, TAG_EXIF_IFD)).ifd;
  const gps = readIfd(pointer(ifd0, TAG_GPS_IFD)).ifd;
  const ifd1 = readIfd(first.next).ifd;

  let thumbnailBytes = 0;
  const thumbLen = pointer(ifd1, 0x0202);
  const thumbOff = pointer(ifd1, 0x0201);
  if (thumbLen > 0 && thumbOff > 0 && thumbOff + thumbLen <= len) thumbnailBytes = thumbLen;

  return { littleEndian: little, ifd0, exif, gps, ifd1, thumbnailBytes };
}

/** EXIF ASCII는 원래 7비트지만 실제로는 UTF-8을 넣는 기기가 많다. UTF-8로 풀 수 있으면 그렇게 읽는다. */
function decodeLatin1Utf8(s: string): string {
  if (!/[\x80-\xff]/.test(s)) return s;
  try {
    const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return s;
  }
}

/** 값 → 숫자 (첫 원소). 유리수는 나눠서. */
export function num(entry: TagEntry | undefined, index = 0): number | null {
  if (!entry) return null;
  const v = entry.value;
  if (typeof v === "string") return null;
  if (v instanceof Uint8Array) return index < v.length ? v[index] : null;
  const x = v[index];
  if (x === undefined) return null;
  if (typeof x === "number") return x;
  return x.den === 0 ? null : x.num / x.den;
}

export function str(entry: TagEntry | undefined): string | null {
  if (!entry) return null;
  return typeof entry.value === "string" && entry.value ? entry.value : null;
}
