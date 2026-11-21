import { INPUT_FORMATS, OUTPUT_FORMATS, type FormatId } from "../formats";
import type { OutputFormat } from "../converters/types";

export interface Pair {
  slug: string;
  from: FormatId;
  to: OutputFormat;
  /** 남긴 조합은 모두 색인 대상 (옛 구조와의 호환을 위해 필드는 유지) */
  indexable: true;
}

/**
 * 형식 조합 랜딩 페이지로 남기는 조합 (2026-11-21, 애드센스 "가치가 별로 없는 콘텐츠" 두 번째 반려 대응).
 *
 * 예전에는 입력×출력 63개 조합마다 페이지를 만들었으나, 본문의 약 88%가 다른 조합과 같은 틀 문장이라
 * 사이트 전체가 '찍어 낸 SEO 페이지'로 보였다. 검색 수요가 확실하고 그 조합에만 해당하는 실측·함정이 있는
 * 8개만 남기고, 나머지는 페이지를 없애고 301로 보낸다(public/_redirects, 테스트가 동기화를 검사).
 * 변환 기능 자체는 홈의 변환기에서 모든 조합을 그대로 쓸 수 있다.
 */
export const KEPT_PAIR_SLUGS = [
  "heic-to-jpg",
  "heic-to-png",
  "webp-to-jpg",
  "webp-to-png",
  "png-to-jpg",
  "jpg-to-png",
  "png-to-ico",
  "png-to-svg",
] as const;

/** AVIF 출력 랜딩은 만들지 않는다 (대부분 브라우저의 canvas가 AVIF 저장을 못 함) */
const LANDING_OUTPUTS = (OUTPUT_FORMATS as OutputFormat[]).filter((f) => f !== "avif");

/** 예전에 페이지가 있었던 모든 조합 (리다이렉트 대상 계산용) */
export const LEGACY_PAIR_SLUGS: string[] = INPUT_FORMATS.flatMap((from) =>
  LANDING_OUTPUTS.filter((to) => to !== from).map((to) => `${from}-to-${to}`),
);

/** 없앤 조합 → 301로 보낼 곳 (언어 접두사를 뺀 경로) */
export function removedPairTarget(slug: string): string {
  // ICO로 바꾸려는 사람은 대개 파비콘을 만들려는 것이다
  if (slug.endsWith("-to-ico")) return "/tools/favicon-generator/";
  return "/";
}

export const REMOVED_PAIR_SLUGS: string[] = LEGACY_PAIR_SLUGS.filter(
  (s) => !(KEPT_PAIR_SLUGS as readonly string[]).includes(s),
);

/** 페이지가 만들어지는 조합 */
export const PAIRS: Pair[] = KEPT_PAIR_SLUGS.map((slug) => {
  const [from, to] = slug.split("-to-") as [FormatId, OutputFormat];
  return { slug, from, to, indexable: true };
});

/** sitemap과 내부 링크에 쓰는 조합 (= PAIRS) */
export const INDEXABLE_PAIRS: Pair[] = PAIRS;

export function getPair(slug: string): Pair | undefined {
  return PAIRS.find((p) => p.slug === slug);
}

/** 내부 링크용: 남아 있는 조합만 돌려준다 (없앤 조합이면 undefined) */
export function getIndexablePair(slug: string): Pair | undefined {
  return getPair(slug);
}
