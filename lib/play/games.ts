import type { Locale } from "../i18n/config";

/** 1차 3종 + 2차 2종(사진·도트 재료는 scripts/build-play-assets.ts) */
export type GameSlug = "color-mix" | "hex-guess" | "gradient-sort" | "photo-color" | "pixel-fill";
export const GAME_SLUGS: readonly GameSlug[] = ["color-mix", "hex-guess", "gradient-sort", "photo-color", "pixel-fill"];

export interface GameInfo {
  slug: GameSlug;
  name: Record<Locale, string>;
  summary: Record<Locale, string>;
}

export const GAMES: GameInfo[] = [
  {
    slug: "color-mix",
    name: { ko: "색 섞기", en: "Color Mix" },
    summary: {
      ko: "색상·채도·밝기 슬라이더로 오늘의 색을 똑같이 만들어 보세요. 기회는 세 번.",
      en: "Match today's color with hue, saturation and lightness sliders. Three tries.",
    },
  },
  {
    slug: "hex-guess",
    name: { ko: "HEX 맞히기", en: "Hex Guess" },
    summary: {
      ko: "색을 보고 6자리 HEX 코드를 여섯 번 안에 맞혀 보세요.",
      en: "Look at the color and find its six-digit hex code in six guesses.",
    },
  },
  {
    slug: "gradient-sort",
    name: { ko: "그라데이션 정렬", en: "Gradient Sort" },
    summary: {
      ko: "뒤섞인 색 칸을 맞바꿔 자연스러운 그라데이션을 완성하세요.",
      en: "Swap the shuffled tiles back into a smooth gradient.",
    },
  },
  {
    slug: "photo-color",
    name: { ko: "사진 속 색 찾기", en: "Find the Color" },
    summary: {
      ko: "오늘의 사진에서 주어진 색 세 가지가 있는 곳을 찾아 눌러 보세요.",
      en: "Find where three given colors appear in today's photo and tap them.",
    },
  },
  {
    slug: "pixel-fill",
    name: { ko: "도트 빈칸 채우기", en: "Pixel Fill" },
    summary: {
      ko: "도트 그림에서 빠진 색을 보기 네 개 중에서 골라 보세요. 하루 다섯 문제.",
      en: "Pick the missing color of a pixel-art sprite from four swatches. Five a day.",
    },
  },
];

export function getGame(slug: string): GameInfo | undefined {
  return GAMES.find((g) => g.slug === slug);
}
