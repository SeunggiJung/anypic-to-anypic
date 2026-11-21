/**
 * 회전 방향(Orientation) 하나만 담은 최소 TIFF(EXIF) 블록.
 * "MM\0*" + IFD 오프셋 8 + 항목 1개(0x0112, SHORT, 1개) + 다음 IFD 0 = 26바이트.
 */
export function orientationTiff(orientation: number): Uint8Array {
  const t = new Uint8Array(26);
  const v = new DataView(t.buffer);
  t.set([0x4d, 0x4d, 0x00, 0x2a], 0);
  v.setUint32(4, 8);
  v.setUint16(8, 1);
  v.setUint16(10, 0x0112);
  v.setUint16(12, 3);
  v.setUint32(14, 1);
  v.setUint16(18, orientation);
  v.setUint32(22, 0);
  return t;
}

let crcTable: Uint32Array | null = null;

/** PNG 청크용 CRC-32 */
export function crc32(data: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
