import type { Locale } from "@/lib/i18n/config";
import type { DecodeErrorCode } from "./imageIo";

const ko = {
  privacy: "파일은 이 브라우저 안에서만 처리되며 서버로 보내지 않습니다.",
  accepts: "PNG, GIF, WebP, BMP를 받습니다. GIF 애니메이션은 첫 프레임만 씁니다.",
  loading: (n: number) => `${n}개 파일을 읽는 중…`,
  loaded: (n: number) => `${n}개 이미지를 불러왔습니다.`,
  errors: {
    format: "PNG, GIF, WebP, BMP가 아닙니다. JPG는 압축 때문에 도트 경계가 번져 있어 이 도구에 맞지 않습니다.",
    tooLarge: "파일이나 이미지 크기가 너무 큽니다.",
    decode: "이미지를 읽지 못했습니다. 파일이 손상되었을 수 있습니다.",
  } satisfies Record<DecodeErrorCode, string>,
  failed: (name: string, why: string) => `${name}: ${why}`,

  optionsHeading: "확대 설정",
  modeLegend: "배율 정하기",
  modeFactor: "배율 직접 고르기",
  modeFit: "긴 변을 정한 크기 이하로",
  factorLabel: "배율",
  restoreOnly: "1× (원래 크기로만 되돌리기)",
  fitLabel: "긴 변 최대 크기(px)",
  fitExplain: (target: number, longest: number, f: number) =>
    `${target} ÷ ${longest} = ${(target / longest).toFixed(2)} → 정수 ${f}배를 씁니다 (긴 변 ${longest * f}px). ` +
    `정수가 아닌 배율로 키우면 원본 픽셀 하나가 어떤 곳은 ${Math.floor(target / longest)}칸, 어떤 곳은 ${Math.floor(target / longest) + 1}칸이 되어 도트 크기가 고르지 않게 됩니다.`,
  fitExact: (target: number, longest: number, f: number) => `${target} ÷ ${longest} = ${f} — 정확히 정수배입니다.`,
  restoreLabel: "이미 확대된 도트는 먼저 원래 픽셀 크기(1×)로 되돌린 뒤 키우기",
  restoreHint: "같은 색이 이어지는 길이의 최대공약수로 원래 한 픽셀의 크기를 추정하고, 블록마다 한 색인지 확인합니다.",
  clampNote: (f: number) => `결과가 너무 커져 이 이미지는 ${f}배까지만 키웁니다.`,

  filesHeading: "이미지",
  addMore: "이미지 추가",
  clear: "모두 지우기",
  remove: (name: string) => `${name} 빼기`,
  select: (name: string) => `${name} 미리 보기`,
  detected: (n: number, w: number, h: number) => `이미 ${n}배로 확대된 도트로 보입니다 (원래 ${w}×${h})`,
  notDetected: "확대되지 않은 원본으로 보입니다",
  outSize: (w: number, h: number, f: number) => `→ ${w}×${h} (${f}배)`,

  previewHeading: "미리 보기",
  original: (w: number, h: number) => `원본 ${w}×${h}`,
  smooth: "일반 확대(부드럽게) — 비교용",
  result: (w: number, h: number) => `결과 ${w}×${h} (실제 크기, 넘치면 스크롤)`,
  previewTooBig: "결과가 커서 미리 보기는 생략합니다. 내려받아 확인하세요.",
  previewWorking: "결과를 만드는 중…",

  paletteHeading: "쓰인 색 (팔레트)",
  paletteSummary: (n: number, more: boolean, stopped: boolean) =>
    stopped ? `색이 65,536가지를 넘습니다. 도트보다는 사진이나 부드럽게 확대된 이미지에 가깝습니다.` : `${n}색${more ? " — 많이 쓰인 256색만 표시" : ""}`,
  transparentInfo: (n: number) => `완전 투명 픽셀 ${n.toLocaleString("ko-KR")}개 (투명은 그대로 유지)`,
  semiInfo: (n: number) => `반투명 픽셀 ${n.toLocaleString("ko-KR")}개`,
  swatch: (hex: string, a: number, count: number) => `${hex}${a < 255 ? ` 알파 ${a}` : ""}, ${count.toLocaleString("ko-KR")}픽셀`,
  copyHex: "색 코드 목록 복사",
  copied: "복사했습니다.",
  manyColorsWarn: "색이 아주 많습니다. 이미 부드럽게 확대되었거나 JPG를 거친 이미지라면 정수배로 키워도 번진 경계는 그대로 남습니다.",

  downloadOne: "PNG 저장",
  downloadAll: (n: number) => `전체 ${n}개 ZIP으로 받기`,
  downloadingAll: "ZIP 만드는 중…",
  done: (name: string) => `${name} 저장을 시작했습니다.`,
  zipName: "pixel-art-upscaled.zip",
};

export type PixelStrings = typeof ko;

const en: PixelStrings = {
  privacy: "Files are processed only inside this browser and are never sent to a server.",
  accepts: "Accepts PNG, GIF, WebP and BMP. For animated GIFs only the first frame is used.",
  loading: (n) => `Reading ${n} file${n === 1 ? "" : "s"}…`,
  loaded: (n) => `Loaded ${n} image${n === 1 ? "" : "s"}.`,
  errors: {
    format: "Not a PNG, GIF, WebP or BMP. JPG compression smears pixel edges, so it does not suit this tool.",
    tooLarge: "The file or image dimensions are too large.",
    decode: "Could not read the image. The file may be damaged.",
  },
  failed: (name, why) => `${name}: ${why}`,

  optionsHeading: "Scaling",
  modeLegend: "How to pick the scale",
  modeFactor: "Choose a multiple",
  modeFit: "Fit the longest side within",
  factorLabel: "Scale",
  restoreOnly: "1× (restore only)",
  fitLabel: "Longest side at most (px)",
  fitExplain: (target, longest, f) =>
    `${target} ÷ ${longest} = ${(target / longest).toFixed(2)} → using a whole ${f}× (longest side ${longest * f} px). ` +
    `With a non-integer scale some source pixels would become ${Math.floor(target / longest)} screen pixels wide and others ${Math.floor(target / longest) + 1}, so the dots would look uneven.`,
  fitExact: (target, longest, f) => `${target} ÷ ${longest} = ${f} — an exact whole multiple.`,
  restoreLabel: "Restore already-enlarged pixel art to 1× before scaling",
  restoreHint: "The original pixel size is estimated from the GCD of same-colour run lengths, then every block is checked to be a single colour.",
  clampNote: (f) => `The output would be too large, so this image is capped at ${f}×.`,

  filesHeading: "Images",
  addMore: "Add images",
  clear: "Clear all",
  remove: (name) => `Remove ${name}`,
  select: (name) => `Preview ${name}`,
  detected: (n, w, h) => `Looks already enlarged ${n}× (native ${w}×${h})`,
  notDetected: "Looks like a native 1× image",
  outSize: (w, h, f) => `→ ${w}×${h} (${f}×)`,

  previewHeading: "Preview",
  original: (w, h) => `Original ${w}×${h}`,
  smooth: "Ordinary smooth scaling — for comparison",
  result: (w, h) => `Result ${w}×${h} (actual size, scroll if larger)`,
  previewTooBig: "The result is too large to preview here. Download it to check.",
  previewWorking: "Building the result…",

  paletteHeading: "Colours used (palette)",
  paletteSummary: (n, more, stopped) =>
    stopped ? "More than 65,536 colours. This looks more like a photo or a smoothly resized image than pixel art." : `${n} colour${n === 1 ? "" : "s"}${more ? " — showing the 256 most used" : ""}`,
  transparentInfo: (n) => `${n.toLocaleString("en-US")} fully transparent pixels (transparency is kept)`,
  semiInfo: (n) => `${n.toLocaleString("en-US")} semi-transparent pixels`,
  swatch: (hex, a, count) => `${hex}${a < 255 ? ` alpha ${a}` : ""}, ${count.toLocaleString("en-US")} px`,
  copyHex: "Copy colour codes",
  copied: "Copied.",
  manyColorsWarn: "This image has a lot of colours. If it was already smoothly resized or saved as JPG, whole-number scaling keeps the blurred edges as they are.",

  downloadOne: "Save PNG",
  downloadAll: (n) => `Download all ${n} as ZIP`,
  downloadingAll: "Building ZIP…",
  done: (name) => `Started saving ${name}.`,
  zipName: "pixel-art-upscaled.zip",
};

export const PIXEL_STRINGS: Record<Locale, PixelStrings> = { ko, en };
