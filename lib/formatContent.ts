import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { FormatDetailId } from "./formats";
import type { Locale } from "./i18n/config";

/**
 * 형식 상세 페이지 원고: content/formats/<언어>/<id>.mdx
 * front matter: title(메타 제목), h1, description(메타 설명), lead(제목 아래 한두 문장), updated(YYYY-MM-DD)
 * 수치는 원고에 직접 쓰고, 측정 방법을 본문에 밝힌다(재현 스크립트는 저장소 밖).
 */
export interface FormatContent {
  title: string;
  h1: string;
  description: string;
  lead: string;
  updated: string;
  content: string;
}

export function getFormatContent(lang: Locale, id: FormatDetailId): FormatContent {
  const file = path.join(process.cwd(), "content", "formats", lang, `${id}.mdx`);
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const key of ["title", "h1", "description", "lead", "updated"]) {
    if (!data[key]) throw new Error(`content/formats/${lang}/${id}.mdx: front matter "${key}" 필요`);
  }
  const updated = data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : String(data.updated);
  return {
    title: String(data.title),
    h1: String(data.h1),
    description: String(data.description),
    lead: String(data.lead),
    updated,
    content,
  };
}
