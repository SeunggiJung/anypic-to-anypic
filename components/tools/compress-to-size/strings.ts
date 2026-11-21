import type { Locale } from "@/lib/i18n";

/** 목표 용량 도구 UI 문구 (이 도구 전용. 공용 메시지 파일과 분리) */
export interface CompressStrings {
  settingsHeading: string;
  targetLegend: string;
  custom: string;
  customLabel: string;
  kbNote: string;
  formatLegend: string;
  formatHint: string;
  limitLabel: string;
  limitPxLabel: string;
  limitHint: string;
  resultsHeading: string;
  queued: string;
  working: string;
  original: string;
  result: string;
  quality: string;
  bytes: (n: string) => string;
  dimensions: string;
  resized: (from: string) => string;
  met: string;
  notMet: string;
  alreadySmall: string;
  download: string;
  downloadZip: (n: number) => string;
  zipping: string;
  rerun: string;
  clear: string;
  remove: (name: string) => string;
  preview: (name: string) => string;
  status: (done: number, total: number, missed: number) => string;
  errors: {
    tooLarge: (mb: number) => string;
    unknownFormat: string;
    decode: string;
    encode: (format: string) => string;
  };
}

const ko: CompressStrings = {
  settingsHeading: "설정",
  targetLegend: "목표 용량 (이하)",
  custom: "직접 입력",
  customLabel: "목표 용량 직접 입력 (KB)",
  kbNote:
    "1KB = 1,000바이트로 계산합니다. 200KB를 고르면 200,000바이트 이하로 맞추므로, 1KB를 1,024바이트로 보는 사이트(204,800바이트)에서도 함께 통과합니다.",
  formatLegend: "저장 형식",
  formatHint:
    "PNG는 화질을 낮추는 설정이 없는 무손실 형식이라, 사진을 목표 용량에 맞추려면 크기만 크게 줄여야 합니다. 그래서 JPG와 WebP만 제공합니다. JPG는 투명한 부분을 흰색으로 채웁니다.",
  limitLabel: "긴 변 최대 크기 제한",
  limitPxLabel: "긴 변 최대 크기 (px)",
  limitHint: "제출처가 가로·세로 크기도 정해 두었다면 켜세요. 용량을 맞추려고 더 줄여야 하면 이보다 작아질 수 있습니다.",
  resultsHeading: "결과",
  queued: "대기 중",
  working: "맞추는 중…",
  original: "원본",
  result: "결과",
  quality: "품질",
  bytes: (n) => `${n}바이트`,
  dimensions: "크기",
  resized: (from) => `원본 ${from}에서 줄임`,
  met: "목표 이하",
  notMet: "목표에 못 미침",
  alreadySmall: "원본이 이미 목표보다 작습니다. 다시 저장한 결과도 함께 드리지만, 원본을 그대로 내도 됩니다.",
  download: "받기",
  downloadZip: (n) => `${n}개 모두 ZIP으로 받기`,
  zipping: "ZIP 만드는 중…",
  rerun: "지금 설정으로 다시 맞추기",
  clear: "모두 지우기",
  remove: (name) => `${name} 목록에서 빼기`,
  preview: (name) => `${name} 결과 미리보기`,
  status: (done, total, missed) =>
    `${total}개 중 ${done}개 완료${missed ? `, ${missed}개는 목표에 못 미침` : ""}`,
  errors: {
    tooLarge: (mb) => `파일이 너무 큽니다 (최대 ${mb}MB).`,
    unknownFormat: "이미지 형식을 알아볼 수 없습니다.",
    decode: "이미지를 읽지 못했습니다. 파일이 손상되었거나 이 브라우저가 지원하지 않는 형식일 수 있습니다.",
    encode: (format) => `이 브라우저는 ${format} 저장을 지원하지 않습니다. 다른 형식을 고르세요.`,
  },
};

const en: CompressStrings = {
  settingsHeading: "Settings",
  targetLegend: "Target size (at most)",
  custom: "Custom",
  customLabel: "Custom target size (KB)",
  kbNote:
    "1 KB is counted as 1,000 bytes. Picking 200 KB means 200,000 bytes or less, so the file also passes sites that count 1 KB as 1,024 bytes (204,800 bytes).",
  formatLegend: "Output format",
  formatHint:
    "PNG is lossless and has no quality setting, so the only way to squeeze a photo into a PNG size limit is to shrink it a lot. That is why only JPG and WebP are offered. JPG fills transparent areas with white.",
  limitLabel: "Limit the long edge",
  limitPxLabel: "Maximum long edge (px)",
  limitHint: "Turn this on if the upload form also limits width or height. The image may end up smaller than this if needed to reach the size.",
  resultsHeading: "Results",
  queued: "Waiting",
  working: "Fitting…",
  original: "Original",
  result: "Result",
  quality: "Quality",
  bytes: (n) => `${n} bytes`,
  dimensions: "Dimensions",
  resized: (from) => `scaled down from ${from}`,
  met: "Under target",
  notMet: "Target not reached",
  alreadySmall: "The original is already under the target. A re-saved copy is below, but the original works as is.",
  download: "Download",
  downloadZip: (n) => `Download all ${n} as ZIP`,
  zipping: "Building ZIP…",
  rerun: "Refit with current settings",
  clear: "Clear all",
  remove: (name) => `Remove ${name} from the list`,
  preview: (name) => `Preview of the result for ${name}`,
  status: (done, total, missed) =>
    `${done} of ${total} done${missed ? `, ${missed} could not reach the target` : ""}`,
  errors: {
    tooLarge: (mb) => `File is too large (max ${mb} MB).`,
    unknownFormat: "Could not recognize the image format.",
    decode: "Could not read the image. The file may be damaged or in a format this browser cannot open.",
    encode: (format) => `This browser cannot save ${format}. Pick another format.`,
  },
};

const STRINGS: Record<Locale, CompressStrings> = { ko, en };

export function getCompressStrings(lang: Locale): CompressStrings {
  return STRINGS[lang];
}
