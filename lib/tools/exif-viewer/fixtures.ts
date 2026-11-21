/**
 * 테스트용 합성 파일 만들기 (EXIF/TIFF, JPEG, PNG, WebP, HEIC 상자 구조).
 * 실제 사진은 쓰지 않는다. 값은 모두 지어낸 샘플이다.
 */
import { crc32 } from "./build";

export type FixtureValue = string | number[] | Array<[number, number]> | Uint8Array;
export interface FixtureEntry {
  tag: number;
  /** 2 ASCII, 3 SHORT, 4 LONG, 5 RATIONAL, 7 UNDEFINED, 10 SRATIONAL, 1 BYTE */
  type: number;
  value: FixtureValue;
}

export interface FixtureTiff {
  little: boolean;
  ifd0: FixtureEntry[];
  exif?: FixtureEntry[];
  gps?: FixtureEntry[];
  thumbnail?: Uint8Array;
}

function encode(e: FixtureEntry, little: boolean): { bytes: Uint8Array; count: number } {
  const v = e.value;
  if (e.type === 2) {
    const s = Array.from(new TextEncoder().encode(String(v)));
    s.push(0);
    return { bytes: Uint8Array.from(s), count: s.length };
  }
  if (v instanceof Uint8Array) return { bytes: v, count: v.length };
  const arr = v as unknown[];
  const size = { 1: 1, 3: 2, 4: 4, 5: 8, 7: 1, 10: 8 }[e.type] ?? 1;
  const out = new Uint8Array(arr.length * size);
  const dv = new DataView(out.buffer);
  arr.forEach((x, i) => {
    const at = i * size;
    if (e.type === 1 || e.type === 7) out[at] = x as number;
    else if (e.type === 3) dv.setUint16(at, x as number, little);
    else if (e.type === 4) dv.setUint32(at, x as number, little);
    else if (e.type === 5) {
      const [n, d] = x as [number, number];
      dv.setUint32(at, n, little);
      dv.setUint32(at + 4, d, little);
    } else if (e.type === 10) {
      const [n, d] = x as [number, number];
      dv.setInt32(at, n, little);
      dv.setInt32(at + 4, d, little);
    }
  });
  return { bytes: out, count: arr.length };
}

export function buildTiff(spec: FixtureTiff): Uint8Array {
  const little = spec.little;
  const ifd0 = [...spec.ifd0];
  // 포인터 항목 자리 (값은 아래에서 채운다)
  if (spec.exif) ifd0.push({ tag: 0x8769, type: 4, value: [0] });
  if (spec.gps) ifd0.push({ tag: 0x8825, type: 4, value: [0] });
  const ifd1: FixtureEntry[] | null = spec.thumbnail
    ? [
        { tag: 0x0201, type: 4, value: [0] },
        { tag: 0x0202, type: 4, value: [spec.thumbnail.length] },
      ]
    : null;
  const lists: Array<FixtureEntry[] | null> = [ifd0, spec.exif ?? null, spec.gps ?? null, ifd1];
  const offsets: number[] = [];
  let off = 8;
  for (const l of lists) {
    offsets.push(l ? off : 0);
    if (l) off += 2 + l.length * 12 + 4;
  }
  const thumbAt = off;
  let dataAt = off + (spec.thumbnail?.length ?? 0);
  if (dataAt & 1) dataAt++;

  // 포인터 채우기
  if (spec.exif) ifd0.find((e) => e.tag === 0x8769)!.value = [offsets[1]];
  if (spec.gps) ifd0.find((e) => e.tag === 0x8825)!.value = [offsets[2]];
  if (ifd1) ifd1[0].value = [thumbAt];

  const chunks: Array<{ at: number; bytes: Uint8Array }> = [];
  const head = new Uint8Array(8);
  const hv = new DataView(head.buffer);
  head.set(little ? [0x49, 0x49] : [0x4d, 0x4d], 0);
  hv.setUint16(2, 42, little);
  hv.setUint32(4, 8, little);
  chunks.push({ at: 0, bytes: head });
  if (spec.thumbnail) chunks.push({ at: thumbAt, bytes: spec.thumbnail });

  lists.forEach((l, idx) => {
    if (!l) return;
    const sorted = [...l].sort((a, b) => a.tag - b.tag);
    const ifd = new Uint8Array(2 + sorted.length * 12 + 4);
    const v = new DataView(ifd.buffer);
    v.setUint16(0, sorted.length, little);
    sorted.forEach((e, i) => {
      const at = 2 + i * 12;
      const { bytes, count } = encode(e, little);
      v.setUint16(at, e.tag, little);
      v.setUint16(at + 2, e.type, little);
      v.setUint32(at + 4, count, little);
      if (bytes.length <= 4) ifd.set(bytes, at + 8);
      else {
        v.setUint32(at + 8, dataAt, little);
        chunks.push({ at: dataAt, bytes });
        dataAt += bytes.length + (bytes.length & 1);
      }
    });
    // IFD0 → IFD1 링크
    if (idx === 0 && ifd1) v.setUint32(2 + sorted.length * 12, offsets[3], little);
    chunks.push({ at: offsets[idx], bytes: ifd });
  });

  const out = new Uint8Array(dataAt);
  for (const c of chunks) out.set(c.bytes, c.at);
  return out;
}

/** 위도 37°33'59.4"N, 경도 126°58'40.8"E, 고도 38.5m 같은 지어낸 샘플 위치가 든 EXIF */
export function sampleTiff(little: boolean, opts: { orientation?: number; withGps?: boolean } = {}): Uint8Array {
  const { orientation = 6, withGps = true } = opts;
  return buildTiff({
    little,
    ifd0: [
      { tag: 0x010f, type: 2, value: "SampleMaker" },
      { tag: 0x0110, type: 2, value: "Phone X1" },
      { tag: 0x0112, type: 3, value: [orientation] },
      { tag: 0x0131, type: 2, value: "Camera 1.0" },
      { tag: 0x0132, type: 2, value: "2026:05:01 14:30:00" },
      { tag: 0x013b, type: 2, value: "Sample Artist" },
    ],
    exif: [
      { tag: 0x829a, type: 5, value: [[1, 125]] },
      { tag: 0x829d, type: 5, value: [[18, 10]] },
      { tag: 0x8827, type: 3, value: [100] },
      { tag: 0x9003, type: 2, value: "2026:05:01 14:22:03" },
      { tag: 0x9011, type: 2, value: "+09:00" },
      { tag: 0x9204, type: 10, value: [[-1, 3]] },
      { tag: 0x9209, type: 3, value: [16] },
      { tag: 0x920a, type: 5, value: [[42, 10]] },
      { tag: 0x927c, type: 7, value: new Uint8Array(40).fill(7) },
      { tag: 0xa002, type: 4, value: [4032] },
      { tag: 0xa003, type: 4, value: [3024] },
      { tag: 0xa405, type: 3, value: [26] },
      { tag: 0xa431, type: 2, value: "SN0000123" },
      { tag: 0xa434, type: 2, value: "Back Camera 4.2mm f/1.8" },
    ],
    gps: withGps
      ? [
          { tag: 0x0000, type: 1, value: [2, 2, 0, 0] },
          { tag: 0x0001, type: 2, value: "N" },
          { tag: 0x0002, type: 5, value: [[37, 1], [33, 1], [5940, 100]] },
          { tag: 0x0003, type: 2, value: "E" },
          { tag: 0x0004, type: 5, value: [[126, 1], [58, 1], [4080, 100]] },
          { tag: 0x0005, type: 1, value: [0] },
          { tag: 0x0006, type: 5, value: [[385, 10]] },
          { tag: 0x0007, type: 5, value: [[5, 1], [22, 1], [3, 1]] },
          { tag: 0x001d, type: 2, value: "2026:05:01" },
        ]
      : undefined,
    thumbnail: Uint8Array.from([0xff, 0xd8, 0xff, 0xd9, 1, 2, 3, 4]),
  });
}

function segment(marker: number, body: Uint8Array): Uint8Array {
  const len = body.length + 2;
  const out = new Uint8Array(2 + len);
  out.set([0xff, marker, len >> 8, len & 0xff], 0);
  out.set(body, 4);
  return out;
}

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

export function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function exifSegment(tiff: Uint8Array): Uint8Array {
  return segment(0xe1, concat([ascii("Exif\0\0"), tiff]));
}

/**
 * 구조만 맞춘 JPEG (디코딩은 안 되지만 세그먼트 구조는 유효).
 * 압축 데이터에 0xFF00 채움과 RST 마커를 넣어 경계 처리를 시험한다.
 */
export function syntheticJpeg(opts: { tiff?: Uint8Array; extras?: boolean; trailing?: boolean } = {}): Uint8Array {
  const parts: Uint8Array[] = [Uint8Array.from([0xff, 0xd8])];
  parts.push(segment(0xe0, concat([ascii("JFIF\0"), Uint8Array.from([1, 1, 0, 0, 1, 0, 1, 0, 0])])));
  if (opts.tiff) parts.push(exifSegment(opts.tiff));
  if (opts.extras) {
    parts.push(segment(0xe1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>sample</x:xmpmeta>")));
    parts.push(segment(0xe2, concat([ascii("ICC_PROFILE\0"), Uint8Array.from([1, 1, 9, 9, 9])])));
    parts.push(segment(0xe2, concat([ascii("MPF\0"), Uint8Array.from([0, 0, 0, 0])])));
    parts.push(segment(0xed, ascii("Photoshop 3.0\u00008BIM sample")));
    parts.push(segment(0xee, concat([ascii("Adobe"), Uint8Array.from([0, 100, 0, 0, 0, 0, 1])])));
    parts.push(segment(0xfe, ascii("sample comment")));
  }
  parts.push(segment(0xdb, new Uint8Array(65).fill(1)));
  parts.push(segment(0xc0, Uint8Array.from([8, 0, 16, 0, 16, 1, 1, 0x11, 0])));
  parts.push(segment(0xc4, new Uint8Array(20).fill(2)));
  parts.push(segment(0xda, Uint8Array.from([1, 1, 0, 0, 63, 0])));
  parts.push(Uint8Array.from([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56, 0xff, 0xff, 0x00, 0x78]));
  parts.push(Uint8Array.from([0xff, 0xd9]));
  if (opts.trailing) parts.push(concat([Uint8Array.from([0xff, 0xd8]), ascii("second image with its own data")]));
  return concat(parts);
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  out.set(ascii(type), 4);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

export function syntheticPng(tiff?: Uint8Array): Uint8Array {
  return concat([
    Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])),
    pngChunk("iCCP", ascii("icc\0\0zz")),
    ...(tiff ? [pngChunk("eXIf", tiff)] : []),
    pngChunk("tEXt", ascii("Software\0Sample Editor")),
    pngChunk("iTXt", ascii("XML:com.adobe.xmp\0\0\0\0\0<x/>")),
    pngChunk("tIME", Uint8Array.from([7, 234, 5, 1, 12, 0, 0])),
    pngChunk("IDAT", Uint8Array.from([0x78, 0x9c, 0x63, 0x60, 0x60, 0x60, 0, 0, 0, 4, 0, 1])),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

function riffChunk(id: string, data: Uint8Array): Uint8Array {
  const pad = data.length & 1;
  const out = new Uint8Array(8 + data.length + pad);
  out.set(ascii(id), 0);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

export function syntheticWebp(tiff: Uint8Array, exifPrefix = false): Uint8Array {
  const vp8x = new Uint8Array(10);
  vp8x[0] = 0x08 | 0x04; // EXIF + XMP
  const body = concat([
    ascii("WEBP"),
    riffChunk("VP8X", vp8x),
    riffChunk("VP8 ", new Uint8Array(13).fill(5)), // 홀수 길이 → 패딩 바이트
    riffChunk("EXIF", exifPrefix ? concat([ascii("Exif\0\0"), tiff]) : tiff),
    riffChunk("XMP ", ascii("<x:xmpmeta/>")),
  ]);
  const head = new Uint8Array(8);
  head.set(ascii("RIFF"), 0);
  new DataView(head.buffer).setUint32(4, body.length, true);
  return concat([head, body]);
}

function box(type: string, ...content: Uint8Array[]): Uint8Array {
  const body = concat(content);
  const out = new Uint8Array(8 + body.length);
  new DataView(out.buffer).setUint32(0, out.length);
  out.set(ascii(type), 4);
  out.set(body, 8);
  return out;
}

const u16 = (n: number) => Uint8Array.from([n >> 8, n & 0xff]);
const u32 = (n: number) => Uint8Array.from([n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]);

/** ftyp + meta(iinf, iloc) + mdat 구조만 갖춘 HEIC. Exif 항목은 mdat 안에 있다. */
export function syntheticHeic(tiff: Uint8Array): Uint8Array {
  const exifItem = concat([u32(6), ascii("Exif\0\0"), tiff]);
  const ftyp = box("ftyp", ascii("heic"), u32(0), ascii("mif1heic"));
  const infe = (id: number, type: string, extra = new Uint8Array(0)) =>
    box("infe", u32(0x02000000), u16(id), u16(0), ascii(type), Uint8Array.from([0]), extra);
  const iinf = box(
    "iinf",
    u32(0),
    u16(3),
    infe(1, "hvc1"),
    infe(2, "Exif"),
    infe(3, "mime", ascii("application/rdf+xml\0")),
  );
  const build = (exifOffset: number) => {
    const iloc = box(
      "iloc",
      u32(0),
      Uint8Array.from([0x44, 0x00]),
      u16(1),
      u16(2),
      u16(0),
      u16(1),
      u32(exifOffset),
      u32(exifItem.length),
    );
    return box("meta", u32(0), box("hdlr", u32(0), u32(0), ascii("pict"), new Uint8Array(13)), iinf, iloc);
  };
  const metaLen = build(0).length;
  const mdatStart = ftyp.length + metaLen + 8;
  return concat([ftyp, build(mdatStart), box("mdat", exifItem)]);
}
