import type { Locale } from "./i18n/config";

/**
 * 작업별 도구 목록. 각 도구는 고유 URL(/<언어>/tools/<slug>/)과 고유 UI를 가진다.
 * (같은 변환기에 제목만 바꾼 페이지가 아니다 — 2026-11 애드센스 "가치가 별로 없는 콘텐츠" 대응)
 *
 * 도구 하나 = 다음 파일들:
 * - app/[lang]/tools/<slug>/page.tsx       라우트 (ToolPage 셸 사용)
 * - components/tools/<slug>/…               도구 UI ("use client")
 * - lib/tools/<slug>/…                      순수 로직 + 단위 테스트
 * - content/tools/<ko|en>/<slug>.mdx        도구 아래에 붙는 설명 글 (사용법·원리·실측·한계)
 */
export type ToolSlug = "compress-to-size" | "exif-viewer" | "favicon-generator" | "pixel-art-upscale" | "sprite-sheet";

export interface ToolInfo {
  slug: ToolSlug;
  /** 도구 목록·내비게이션에 쓰는 짧은 이름 */
  name: Record<Locale, string>;
  /** 카드에 쓰는 한 줄 요약 */
  summary: Record<Locale, string>;
}

export const TOOLS: ToolInfo[] = [
  {
    slug: "compress-to-size",
    name: { ko: "목표 용량으로 줄이기", en: "Compress to a target size" },
    summary: {
      ko: "200KB 이하처럼 정해진 용량에 맞춰 화질과 크기를 자동으로 조절합니다.",
      en: "Automatically tunes quality and dimensions to fit a size limit such as 200 KB.",
    },
  },
  {
    slug: "exif-viewer",
    name: { ko: "사진 정보(EXIF) 보기·지우기", en: "EXIF viewer & remover" },
    summary: {
      ko: "촬영 기기, 날짜, GPS 위치가 들어 있는지 확인하고 한 번에 지웁니다.",
      en: "See whether a photo carries camera, date and GPS data, then strip it in one step.",
    },
  },
  {
    slug: "favicon-generator",
    name: { ko: "파비콘·앱 아이콘 세트 만들기", en: "Favicon & app icon generator" },
    summary: {
      ko: "이미지 하나로 favicon.ico, 180·192·512px PNG, manifest와 HTML 코드를 ZIP으로 만듭니다.",
      en: "Turns one image into favicon.ico, 180/192/512 px PNGs, a manifest and HTML tags in one ZIP.",
    },
  },
  {
    slug: "pixel-art-upscale",
    name: { ko: "도트(픽셀 아트) 선명하게 키우기", en: "Pixel art upscaler" },
    summary: {
      ko: "흐려지지 않게 2배·4배·8배 정수배로 키우고 쓰인 색 팔레트를 보여 줍니다.",
      en: "Scales pixel art by whole multiples (2×, 4×, 8×) without blur and lists its palette.",
    },
  },
  {
    slug: "sprite-sheet",
    name: { ko: "스프라이트 시트 자르기·합치기", en: "Sprite sheet splitter & packer" },
    summary: {
      ko: "게임용 스프라이트 시트를 칸별 이미지로 나누거나, 여러 장을 한 시트로 합칩니다.",
      en: "Splits a game sprite sheet into frames, or packs several images into one sheet.",
    },
  },
];

export function getTool(slug: string): ToolInfo | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
