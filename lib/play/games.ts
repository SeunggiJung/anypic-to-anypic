import type { Locale } from "../i18n/config";

/** 1차 게임 (2026-12). 2차(photo-color, pixel-fill)는 재료가 준비되면 같은 틀에 추가한다 */
export type GameSlug = "color-mix" | "hex-guess" | "gradient-sort";
export const GAME_SLUGS: readonly GameSlug[] = ["color-mix", "hex-guess", "gradient-sort"];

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
];

/** 허브에 '준비 중'으로만 보여 주는 2차 게임 */
export const UPCOMING: Array<{ slug: string; name: Record<Locale, string> }> = [
  { slug: "photo-color", name: { ko: "사진 속 색 찾기", en: "Find the Color" } },
  { slug: "pixel-fill", name: { ko: "도트 빈칸 채우기", en: "Pixel Fill" } },
];

export function getGame(slug: string): GameInfo | undefined {
  return GAMES.find((g) => g.slug === slug);
}
