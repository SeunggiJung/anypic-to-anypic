import { readHeic, isHeif } from "./heic";
import { isJpeg, jpegImageData, readJpeg, stripJpeg } from "./jpeg";
import { isPng, pngImageData, readPng, stripPng } from "./png";
import { TAG_ORIENTATION, num } from "./tiff";
import { StripError, type ContainerFormat, type MetadataReport, type StripMode, type StripResult } from "./types";
import { isWebp, readWebp, stripWebp, webpImageData } from "./webp";

export * from "./types";
export { describeTiff, type FieldGroups, type Field, type GpsPosition } from "./fields";

export function sniffContainer(b: Uint8Array): ContainerFormat | null {
  if (isJpeg(b)) return "jpg";
  if (isPng(b)) return "png";
  if (isWebp(b)) return "webp";
  if (isHeif(b)) return "heic";
  return null;
}

/** 파일 바이트에서 메타데이터를 찾는다. 지원하지 않는 형식이면 null */
export function readMetadata(b: Uint8Array): MetadataReport | null {
  const format = sniffContainer(b);
  if (!format) return null;
  const r =
    format === "jpg" ? readJpeg(b) : format === "png" ? readPng(b) : format === "webp" ? readWebp(b) : readHeic(b);
  return { format, ...r };
}

export function canStrip(format: ContainerFormat): boolean {
  return format !== "heic";
}

/** EXIF의 회전 방향 값 (2~8만 의미가 있다). 없거나 1이면 null */
export function orientationOf(report: MetadataReport): number | null {
  const o = num(report.tiff?.ifd0.get(TAG_ORIENTATION));
  return o && o >= 2 && o <= 8 ? o : null;
}

/** 메타데이터를 지운 새 파일을 만든다 (무손실, 이미지 데이터는 바이트 그대로) */
export function stripMetadata(b: Uint8Array, mode: StripMode): StripResult {
  const report = readMetadata(b);
  if (!report || !canStrip(report.format)) throw new StripError("unsupported");
  const keep = mode === "keepOrientation" ? orientationOf(report) : null;
  if (report.format === "jpg") return stripJpeg(b, keep);
  if (report.format === "png") return stripPng(b, keep);
  return stripWebp(b, keep);
}

/** 메타데이터를 뺀 실제 이미지 데이터가 바이트 단위로 같은지 확인 */
export function sameImageData(a: Uint8Array, b: Uint8Array): boolean {
  const fa = sniffContainer(a);
  if (!fa || fa !== sniffContainer(b) || fa === "heic") return false;
  const pick = fa === "jpg" ? jpegImageData : fa === "png" ? pngImageData : webpImageData;
  const x = pick(a);
  const y = pick(b);
  if (x.length === 0 || x.length !== y.length) return false;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}
