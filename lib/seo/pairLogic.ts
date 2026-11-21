import type { KEPT_PAIR_SLUGS } from "./pairs";

export type KeptPairSlug = (typeof KEPT_PAIR_SLUGS)[number];

/**
 * 조합 랜딩 페이지 콘텐츠의 구조 (언어와 무관).
 *
 * 2026-11-21 애드센스 "가치가 별로 없는 콘텐츠" 두 번째 반려 대응으로, 형식 특성에서 문장을 찍어 내던 생성기를 없애고
 * 남긴 8개 조합마다 직접 쓴 내용만 보여 준다. 문장 안의 `[글자](/경로/)`는 페이지에서 언어 접두사가 붙은 링크가 된다.
 */
export interface PairTable {
  caption: string;
  head: string[];
  rows: string[][];
}

export interface PairMeasured {
  /** 무엇을 쟀는지 (이미지 설명) */
  input: string;
  /** 어떤 설정·방법으로 쟀는지 */
  settings: string;
  tables: PairTable[];
  /** 한 줄 결론 */
  takeaway: string;
  /** 숫자가 이미지·환경에 따라 달라진다는 이 조합에 맞는 단서 */
  note: string;
  image?: { src: string; alt: string; width: number; height: number };
}

export interface PairContent {
  /** 검색 결과 제목 */
  title: string;
  description: string;
  h1: string;
  /** H1 바로 아래: 이 페이지가 어떤 상황을 위한 것인지 */
  purpose: string[];
  /** 변환기보다 위에 크게 보여 줄 안내 (예: png-to-ico → 파비콘 세트 도구) */
  callout?: { title: string; body: string };
  /** 변환기 바로 아래 "바꾸기 전에 확인할 것" */
  watchOut: string[];
  measured: PairMeasured;
  /** 이 조합에만 해당하는 설명 (선택) */
  sections: Array<{ title: string; body: string[] }>;
  faq: Array<{ q: string; a: string }>;
  /** 이 작업에 도움이 되는 도구·가이드 (경로는 언어 접두사 없이) */
  links: Array<{ href: string; label: string; note: string }>;
}

export type PairPages = Record<KeptPairSlug, PairContent>;

/** 문장 속 `[글자](/경로/)` 링크 표기 */
export const INLINE_LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;
