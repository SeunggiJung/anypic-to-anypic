import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Locale } from "./i18n/config";
import type { ToolSlug } from "./tools";

/**
 * 도구 페이지 원고: content/tools/<언어>/<slug>.mdx
 * front matter: title(메타 제목), h1, description(메타 설명), lead(도구 위 한두 문장), updated(YYYY-MM-DD)
 * 본문은 도구 아래에 붙는다. 본문 중간의 첫 `## ` 제목 앞에서 광고 자리를 나누지 않는다(도구 근처 광고 금지).
 */
export interface ToolContent {
  title: string;
  h1: string;
  description: string;
  lead: string;
  updated: string;
  content: string;
}

export function getToolContent(lang: Locale, slug: ToolSlug): ToolContent {
  const file = path.join(process.cwd(), "content", "tools", lang, `${slug}.mdx`);
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const key of ["title", "h1", "description", "lead", "updated"]) {
    if (!data[key]) throw new Error(`content/tools/${lang}/${slug}.mdx: front matter "${key}" 필요`);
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
