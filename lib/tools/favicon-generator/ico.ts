/**
 * 여러 크기를 한 파일에 담는 ICO 작성기 (순수 함수, DOM 없음).
 *
 * ICO 구조 (모든 정수는 little-endian):
 *   ICONDIR       6바이트   reserved(0) · type(1 = 아이콘) · 이미지 수
 *   ICONDIRENTRY 16바이트 × 이미지 수
 *                 width(1) · height(1) (0 = 256) · 색 수(0) · reserved(0)
 *                 planes(2) · bitCount(2) · 데이터 크기(4) · 데이터 위치(4)
 *   이미지 데이터  항목 순서대로 이어 붙임. 여기서는 각 항목이 PNG 파일 그대로다
 *                 (Windows Vista 이후와 현대 브라우저가 읽는 PNG 압축 아이콘).
 */

export interface IcoImage {
  width: number;
  height: number;
  /** PNG 파일 바이트 */
  png: Uint8Array;
}

export interface IcoEntry {
  width: number;
  height: number;
  colorCount: number;
  planes: number;
  bitCount: number;
  size: number;
  offset: number;
}

export const ICO_HEADER_SIZE = 6;
export const ICO_ENTRY_SIZE = 16;
export const ICO_MAX_SIDE = 256;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function isPng(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((b, i) => bytes[i] === b);
}

/** 여러 PNG를 한 ICO로 묶는다. 작은 크기부터 순서대로 기록한다. */
export function encodeMultiIco(images: IcoImage[]): Uint8Array {
  if (images.length === 0) throw new Error("ICO에는 이미지가 하나 이상 필요합니다");
  if (images.length > 0xffff) throw new Error("이미지가 너무 많습니다");
  for (const img of images) {
    if (!(img.width >= 1 && img.width <= ICO_MAX_SIDE && img.height >= 1 && img.height <= ICO_MAX_SIDE)) {
      throw new Error(`ICO 이미지 크기는 1~256px이어야 합니다 (${img.width}×${img.height})`);
    }
    if (!isPng(img.png)) throw new Error("ICO 항목은 PNG 데이터여야 합니다");
  }
  const sorted = [...images].sort((a, b) => a.width * a.height - b.width * b.height);

  const tableSize = ICO_HEADER_SIZE + ICO_ENTRY_SIZE * sorted.length;
  const total = tableSize + sorted.reduce((n, img) => n + img.png.length, 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, sorted.length, true);

  let offset = tableSize;
  sorted.forEach((img, i) => {
    const p = ICO_HEADER_SIZE + i * ICO_ENTRY_SIZE;
    out[p] = img.width >= ICO_MAX_SIDE ? 0 : img.width;
    out[p + 1] = img.height >= ICO_MAX_SIDE ? 0 : img.height;
    out[p + 2] = 0; // 팔레트 색 수 (트루컬러는 0)
    out[p + 3] = 0; // reserved
    view.setUint16(p + 4, 1, true); // color planes
    view.setUint16(p + 6, 32, true); // bits per pixel
    view.setUint32(p + 8, img.png.length, true);
    view.setUint32(p + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}

/** ICO 헤더와 디렉터리를 읽는다 (테스트·검증용). 형식이 맞지 않으면 예외. */
export function parseIco(bytes: Uint8Array): { count: number; entries: IcoEntry[] } {
  if (bytes.length < ICO_HEADER_SIZE) throw new Error("ICO 헤더가 짧습니다");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(0, true) !== 0 || view.getUint16(2, true) !== 1) throw new Error("ICO 파일이 아닙니다");
  const count = view.getUint16(4, true);
  if (bytes.length < ICO_HEADER_SIZE + count * ICO_ENTRY_SIZE) throw new Error("ICO 디렉터리가 잘렸습니다");
  const entries: IcoEntry[] = [];
  for (let i = 0; i < count; i++) {
    const p = ICO_HEADER_SIZE + i * ICO_ENTRY_SIZE;
    const entry: IcoEntry = {
      width: bytes[p] || 256,
      height: bytes[p + 1] || 256,
      colorCount: bytes[p + 2],
      planes: view.getUint16(p + 4, true),
      bitCount: view.getUint16(p + 6, true),
      size: view.getUint32(p + 8, true),
      offset: view.getUint32(p + 12, true),
    };
    if (entry.offset + entry.size > bytes.length) throw new Error("ICO 항목이 파일 밖을 가리킵니다");
    entries.push(entry);
  }
  return { count, entries };
}
