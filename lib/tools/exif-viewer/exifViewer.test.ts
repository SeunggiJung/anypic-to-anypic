import { describe, expect, it } from "vitest";
import { describeTiff, dmsToDecimal } from "./fields";
import { buildTiff, concat, sampleTiff, syntheticHeic, syntheticJpeg, syntheticPng, syntheticWebp } from "./fixtures";
import { orientationOf, readMetadata, sameImageData, stripMetadata, StripError } from "./index";
import { layoutJpeg } from "./jpeg";
import { parseTiff } from "./tiff";
import { extractExifSegment } from "../../converters/exif";

const fieldValue = (list: { id: string; value: string }[], id: string) => list.find((f) => f.id === id)?.value;

describe("parseTiff", () => {
  for (const little of [true, false]) {
    const order = little ? "II(little-endian)" : "MM(big-endian)";

    it(`${order}: IFD0·Exif·GPS·IFD1을 모두 읽는다`, () => {
      const t = parseTiff(sampleTiff(little))!;
      expect(t).not.toBeNull();
      expect(t.littleEndian).toBe(little);
      expect(t.ifd0.get(0x010f)?.value).toBe("SampleMaker");
      expect(t.exif.get(0x8827)?.value).toEqual([100]);
      expect(t.gps.get(0x0001)?.value).toBe("N");
      expect(t.thumbnailBytes).toBe(8);
    });

    it(`${order}: 사람이 읽을 항목으로 정리하고 GPS 유리수를 10진수로 바꾼다`, () => {
      const g = describeTiff(parseTiff(sampleTiff(little)));
      expect(fieldValue(g.camera, "Make")).toBe("SampleMaker");
      expect(fieldValue(g.camera, "Model")).toBe("Phone X1");
      expect(fieldValue(g.camera, "LensModel")).toBe("Back Camera 4.2mm f/1.8");
      expect(fieldValue(g.camera, "BodySerialNumber")).toBe("SN0000123");
      expect(fieldValue(g.capture, "DateTimeOriginal")).toBe("2026-05-01 14:22:03 (UTC+09:00)");
      expect(fieldValue(g.capture, "ExposureTime")).toBe("1/125 s");
      expect(fieldValue(g.capture, "FNumber")).toBe("f/1.8");
      expect(fieldValue(g.capture, "ISO")).toBe("ISO 100");
      expect(fieldValue(g.capture, "FocalLength")).toBe("4.2 mm (35 mm: 26 mm)");
      expect(fieldValue(g.capture, "ExposureBias")).toBe("-0.3 EV");
      expect(g.capture.find((f) => f.id === "Flash")?.raw).toBe(0);
      expect(fieldValue(g.image, "Dimensions")).toBe("4032 × 3024");
      expect(g.image.find((f) => f.id === "Orientation")?.raw).toBe(6);
      expect(fieldValue(g.image, "Software")).toBe("Camera 1.0");
      // 37 + 33/60 + 59.40/3600 = 37.566500, 126 + 58/60 + 40.8/3600 = 126.978
      expect(g.gps!.lat).toBeCloseTo(37.5665, 6);
      expect(g.gps!.lon).toBeCloseTo(126.978, 6);
      expect(g.gps!.alt).toBeCloseTo(38.5, 6);
      expect(fieldValue(g.location, "Latitude")).toBe("37.5665");
      expect(fieldValue(g.location, "GPSDateTime")).toBe("2026-05-01 05:22:03 UTC");
      expect(fieldValue(g.other, "Artist")).toBe("Sample Artist");
      expect(g.other.find((f) => f.id === "MakerNote")?.raw).toBe(40);
      expect(g.other.find((f) => f.id === "Thumbnail")?.raw).toBe(8);
    });
  }

  it("남반구·서반구, 해수면 아래 고도는 음수", () => {
    const tiff = buildTiff({
      little: false,
      ifd0: [],
      gps: [
        { tag: 1, type: 2, value: "S" },
        { tag: 2, type: 5, value: [[33, 1], [52, 1], [0, 1]] },
        { tag: 3, type: 2, value: "W" },
        { tag: 4, type: 5, value: [[70, 1], [30, 1], [0, 1]] },
        { tag: 5, type: 1, value: [1] },
        { tag: 6, type: 5, value: [[12, 1]] },
      ],
    });
    const g = describeTiff(parseTiff(tiff));
    expect(g.gps!.lat).toBeCloseTo(-33.866667, 5);
    expect(g.gps!.lon).toBeCloseTo(-70.5, 6);
    expect(g.gps!.alt).toBe(-12);
  });

  it("좌표 없이 GPS 버전만 있으면 위치로 보지 않는다", () => {
    const tiff = buildTiff({ little: true, ifd0: [], gps: [{ tag: 0, type: 1, value: [2, 2, 0, 0] }] });
    expect(describeTiff(parseTiff(tiff)).gps).toBeNull();
  });

  it("분모 0은 값 없음으로 처리", () => {
    expect(dmsToDecimal([{ num: 10, den: 0 }], "N")).toBeNull();
    expect(dmsToDecimal([{ num: 10, den: 1 }, { num: 0, den: 0 }], "N")).toBe(10);
  });

  it("깨진 데이터에서도 예외 없이 읽을 수 있는 만큼만", () => {
    const tiff = sampleTiff(true);
    for (const cut of [8, 20, 60, 200]) expect(() => parseTiff(tiff.subarray(0, cut))).not.toThrow();
    expect(parseTiff(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]))).toBeNull();
    // IFD가 자기 자신을 가리키는 순환
    const loop = buildTiff({ little: true, ifd0: [{ tag: 0x8769, type: 4, value: [8] }] });
    expect(() => parseTiff(loop)).not.toThrow();
  });
});

describe("JPEG", () => {
  const original = syntheticJpeg({ tiff: sampleTiff(false), extras: true, trailing: true });

  it("세그먼트와 압축 데이터 경계를 정확히 나눈다 (0xFF00·RST 포함)", () => {
    const { parts, complete } = layoutJpeg(original);
    expect(complete).toBe(true);
    expect(parts.at(-1)!.marker).toBe(-2); // EOI 뒤 꼬리
    const eoi = parts.find((p) => p.marker === 0xd9)!;
    expect(original[eoi.start]).toBe(0xff);
    expect(original[eoi.start + 1]).toBe(0xd9);
  });

  it("메타데이터 블록을 종류별로 찾는다", () => {
    const r = readMetadata(original)!;
    expect(r.format).toBe("jpg");
    expect(r.damaged).toBe(false);
    expect(r.blocks.map((b) => b.kind)).toEqual(["jfif", "exif", "xmp", "icc", "mpf", "iptc", "adobe", "comment", "trailing"]);
    expect(describeTiff(r.tiff).gps).not.toBeNull();
  });

  it("전부 지우기: 이미지 데이터는 바이트 그대로, 다시 읽으면 메타데이터 없음", () => {
    const { bytes, removed, keptOrientation } = stripMetadata(original, "all");
    expect(keptOrientation).toBeNull();
    expect(removed.map((b) => b.kind)).toEqual(["exif", "xmp", "mpf", "iptc", "comment", "trailing"]);
    expect(bytes.length).toBeLessThan(original.length);
    const again = readMetadata(bytes)!;
    expect(again.tiff).toBeNull();
    expect(again.blocks.filter((b) => b.removable)).toEqual([]);
    // 색 프로필·JFIF·Adobe는 남긴다
    expect(again.blocks.map((b) => b.kind)).toEqual(["jfif", "icc", "adobe"]);
    expect(sameImageData(original, bytes)).toBe(true);
    expect(extractExifSegment(bytes)).toBeNull();
  });

  it("방향만 남기기: Orientation 하나만 든 26바이트 TIFF를 다시 넣는다", () => {
    const { bytes, keptOrientation } = stripMetadata(original, "keepOrientation");
    expect(keptOrientation).toBe(6);
    const again = readMetadata(bytes)!;
    expect(orientationOf(again)).toBe(6);
    expect(again.tiff!.ifd0.size).toBe(1);
    expect(again.tiff!.exif.size + again.tiff!.gps.size).toBe(0);
    expect(describeTiff(again.tiff).gps).toBeNull();
    expect(sameImageData(original, bytes)).toBe(true);
    // JFIF APP0 바로 뒤에 들어간다
    const { parts } = layoutJpeg(bytes);
    expect(parts[1].marker).toBe(0xe0);
    expect(parts[2].marker).toBe(0xe1);
  });

  it("방향이 1(정상)이면 방향만 남기기도 EXIF를 넣지 않는다", () => {
    const jpg = syntheticJpeg({ tiff: sampleTiff(true, { orientation: 1 }) });
    const { bytes, keptOrientation } = stripMetadata(jpg, "keepOrientation");
    expect(keptOrientation).toBeNull();
    expect(readMetadata(bytes)!.tiff).toBeNull();
  });

  it("두 번 지워도 결과가 같다", () => {
    const once = stripMetadata(original, "keepOrientation").bytes;
    const twice = stripMetadata(once, "keepOrientation").bytes;
    expect(twice).toEqual(once);
  });

  it("EOI가 없는(잘린) 파일은 지우지 않고 알린다", () => {
    const cut = original.subarray(0, original.length - 60);
    expect(readMetadata(cut)!.damaged).toBe(true);
    expect(() => stripMetadata(cut, "all")).toThrow(StripError);
  });

  it("압축 데이터 안에 메타데이터처럼 보이는 바이트가 있어도 건드리지 않는다", () => {
    const base = syntheticJpeg({ tiff: sampleTiff(true) });
    const eoi = base.length - 2;
    // 압축 데이터 중간에 0xFF00으로 채워진 "FFE1" 비슷한 패턴
    const tricky = concat([base.subarray(0, eoi), Uint8Array.from([0xff, 0x00, 0xe1, 0x00, 0x10]), base.subarray(eoi)]);
    const out = stripMetadata(tricky, "all").bytes;
    expect(sameImageData(tricky, out)).toBe(true);
  });
});

describe("PNG", () => {
  const png = syntheticPng(sampleTiff(true));

  it("eXIf와 텍스트·XMP·tIME 청크를 찾는다", () => {
    const r = readMetadata(png)!;
    expect(r.format).toBe("png");
    expect(r.blocks.map((b) => b.kind)).toEqual(["icc", "exif", "text", "xmp", "time"]);
    expect(describeTiff(r.tiff).gps!.lat).toBeCloseTo(37.5665, 6);
  });

  it("지우면 IDAT·iCCP는 그대로, 메타데이터 청크는 없음", () => {
    const { bytes, removed } = stripMetadata(png, "all");
    expect(removed.map((b) => b.kind)).toEqual(["exif", "text", "xmp", "time"]);
    expect(readMetadata(bytes)!.blocks.map((b) => b.kind)).toEqual(["icc"]);
    expect(sameImageData(png, bytes)).toBe(true);
  });

  it("방향만 남기기는 CRC가 맞는 eXIf를 IHDR 뒤에 넣는다", () => {
    const { bytes } = stripMetadata(png, "keepOrientation");
    const r = readMetadata(bytes)!;
    expect(r.damaged).toBe(false);
    expect(orientationOf(r)).toBe(6);
    expect(String.fromCharCode(...bytes.subarray(37, 41))).toBe("eXIf");
  });
});

describe("WebP", () => {
  for (const prefix of [false, true]) {
    it(`EXIF 청크${prefix ? '("Exif\\0\\0" 접두사 포함)' : ""}를 읽고, 지우면 VP8X 비트·RIFF 길이를 고친다`, () => {
      const webp = syntheticWebp(sampleTiff(false), prefix);
      const r = readMetadata(webp)!;
      expect(r.format).toBe("webp");
      expect(r.damaged).toBe(false);
      expect(describeTiff(r.tiff).gps).not.toBeNull();

      const { bytes } = stripMetadata(webp, "all");
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      expect(v.getUint32(4, true)).toBe(bytes.length - 8);
      expect(bytes[20] & 0x0c).toBe(0); // VP8X 데이터 첫 바이트 = 파일의 20번째
      const again = readMetadata(bytes)!;
      expect(again.damaged).toBe(false);
      expect(again.blocks).toEqual([]);
      expect(sameImageData(webp, bytes)).toBe(true);

      const kept = stripMetadata(webp, "keepOrientation").bytes;
      expect(kept[20] & 0x0c).toBe(0x08);
      expect(orientationOf(readMetadata(kept)!)).toBe(6);
    });
  }
});

describe("HEIC (읽기 전용)", () => {
  it("meta/iinf/iloc을 따라 Exif 항목을 읽는다", () => {
    for (const little of [true, false]) {
      const r = readMetadata(syntheticHeic(sampleTiff(little)))!;
      expect(r.format).toBe("heic");
      expect(r.blocks.map((b) => b.kind)).toEqual(["exif", "xmp"]);
      const g = describeTiff(r.tiff);
      expect(fieldValue(g.camera, "Model")).toBe("Phone X1");
      expect(g.gps!.lon).toBeCloseTo(126.978, 6);
    }
  });

  it("HEIC 지우기는 지원하지 않는다고 알린다", () => {
    expect(() => stripMetadata(syntheticHeic(sampleTiff(true)), "all")).toThrow(StripError);
  });
});

it("지원하지 않는 형식은 null", () => {
  expect(readMetadata(Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBeNull();
});
