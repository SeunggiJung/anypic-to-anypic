/**
 * /formats/ 페이지의 실측값. 2026-11-21, sharp 0.35.5(libvips 8.18.7) 기본 설정으로 저장해 잰 바이트 수.
 * - 사진: public/images/guides/test-photos.jpg(직접 찍은 사진 두 장을 이어 붙인 639×420 JPG)를 600×394로 줄인 것.
 *   PSNR은 이 600×394 원본 픽셀과 비교한 값.
 * - 그래픽: 측정용으로 직접 그린 512×512 배지(투명 배경, 반투명 그림자, 글자). SVG 원본 665바이트.
 * - BMP는 sharp가 저장하지 못해 54바이트 헤더 + 픽셀을 그대로 쓴 파일, ICO는 PNG를 담은 아이콘 파일을 직접 조립.
 * 재현 스크립트는 세션 임시 폴더에만 있다(저장소에 없음).
 */

export interface MeasureRow {
  label: string | { ko: string; en: string };
  bytes: number;
  /** dB, 무손실이면 "lossless", 해당 없으면 생략 */
  psnr?: number | "lossless";
  /** 비고 키 (언어별 문구는 FormatsPageText.measure.notes) */
  note?: string;
}

export const PHOTO_SIZE = "600×394";
export const GRAPHIC_SIZE = "512×512";

export const PHOTO_ROWS: MeasureRow[] = [
  { label: "AVIF 50", bytes: 21788, psnr: 34.0 },
  { label: "WebP 80", bytes: 40124, psnr: 36.7 },
  { label: "JPG 80", bytes: 51664, psnr: 36.8 },
  { label: "JPG 90", bytes: 73993, psnr: 39.9 },
  { label: "GIF", bytes: 185969, note: "gif256" },
  { label: { ko: "WebP 무손실", en: "WebP lossless" }, bytes: 265240, psnr: "lossless" },
  { label: "TIFF (LZW)", bytes: 477330, psnr: "lossless" },
  { label: "PNG", bytes: 613284, psnr: "lossless" },
  { label: { ko: "BMP 24비트", en: "BMP 24-bit" }, bytes: 709254, psnr: "lossless", note: "bmpRaw" },
];

/** 같은 PSNR에서의 크기(품질 20~98을 2 간격으로 저장한 점들 사이를 직선으로 이어 어림) */
export const EQUAL_PSNR_ROWS: Array<{ psnr: number; jpg: number; webp: number; avif: number }> = [
  { psnr: 36, jpg: 45.5, webp: 35.8, avif: 29.0 },
  { psnr: 38, jpg: 58.4, webp: 45.9, avif: 37.3 },
  { psnr: 40, jpg: 73.0, webp: 58.1, avif: 46.9 },
];

export const GRAPHIC_ROWS: MeasureRow[] = [
  { label: "SVG", bytes: 665, note: "svgSource" },
  { label: "ICO 16+32+48", bytes: 6299, note: "icoSmall" },
  { label: "AVIF 60", bytes: 10687, note: "lossy" },
  { label: "GIF", bytes: 12935, note: "gifAlpha" },
  { label: { ko: "PNG (256색)", en: "PNG (256 colors)" }, bytes: 18692, note: "pngPalette" },
  { label: { ko: "WebP 무손실", en: "WebP lossless" }, bytes: 24896 },
  { label: "WebP 90", bytes: 26466, note: "lossy" },
  { label: "JPG 90", bytes: 31933, note: "jpgWhite" },
  { label: "ICO 16+32+48+256", bytes: 35227, note: "icoBig" },
  { label: "PNG", bytes: 36225 },
  { label: "TIFF (LZW)", bytes: 56132 },
  { label: { ko: "BMP 32비트", en: "BMP 32-bit" }, bytes: 1048630, note: "bmpRaw" },
];

/** 바이트 → "21.3KB" / "1.0MB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  const kb = bytes / 1024;
  if (kb < 1000) return `${kb.toFixed(1)}KB`;
  return `${(kb / 1024).toFixed(1)}MB`;
}
