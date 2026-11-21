import type { FormatId } from "./formats";

/**
 * 언어별로 번역되는 형식 텍스트. 변환기의 형식 선택 툴팁(summary)과
 * 조합 페이지 문장 생성기(summary·strengths·useCases·compatibility)가 쓴다.
 */
export interface FormatText {
  /** 한 줄 소개 */
  summary: string;
  strengths: string[];
  weaknesses: string[];
  useCases: string[];
  /** 호환성 설명 */
  compatibility: string;
}

/** 본문 안 링크 하나 (경로는 언어 접두사 없이 `/guides/…/`, `/tools/…/`, `/<pair>/`) */
export interface FormatLink {
  href: string;
  label: string;
}

/** /formats/ 비교표의 한 행 (형식별, 언어별 문구) */
export interface FormatRow {
  compression: string;
  transparency: string;
  animation: string;
  use: string;
  browser: string;
}

/** /formats/ 페이지 아래쪽 형식별 섹션 */
export interface FormatSection {
  /** 3~6문장, 실용적인 사실만 */
  body: string[];
  /** 관련 가이드·도구 (존재하지 않는 경로는 페이지에서 걸러낸다) */
  links: FormatLink[];
}

/** "어떤 형식을 써야 하나요?" 한 줄 */
export interface FormatChoice {
  need: string;
  pick: string;
  why: string;
  link?: FormatLink;
}

/** /<lang>/formats/ 통합 비교 페이지 본문 */
export interface FormatsPageText {
  intro: string[];
  rows: Record<FormatId, FormatRow>;
  tableNote: string;
  choices: FormatChoice[];
  measure: {
    intro: string[];
    imagesAlt: string;
    photoTitle: string;
    photoNote: string;
    equalTitle: string;
    equalNote: string;
    graphicTitle: string;
    graphicNote: string;
    figureAlt: string;
    figureCaption: string;
    /** 측정표 행의 비고 (키는 app/[lang]/formats/measurements.ts의 note) */
    notes: Record<string, string>;
  };
  sections: Record<FormatId, FormatSection>;
}
