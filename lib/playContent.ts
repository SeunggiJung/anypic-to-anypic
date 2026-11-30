import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Locale } from "./i18n/config";
import { GAME_SLUGS, type GameSlug } from "./play/games";

/** 게임 허브·게임 페이지 원고: content/play/<언어>/<hub|slug>.mdx (front matter는 형식 상세 페이지와 같음) */
export type PlayPageId = "hub" | GameSlug;
export const PLAY_PAGES: readonly PlayPageId[] = ["hub", ...GAME_SLUGS];

export interface PlayContent {
  title: string;
  h1: string;
  description: string;
  lead: string;
  updated: string;
  content: string;
}

export function getPlayContent(lang: Locale, page: PlayPageId): PlayContent {
  const file = path.join(process.cwd(), "content", "play", lang, `${page}.mdx`);
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const key of ["title", "h1", "description", "lead", "updated"]) {
    if (!data[key]) throw new Error(`content/play/${lang}/${page}.mdx: front matter "${key}" 필요`);
  }
  const updated = data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : String(data.updated);
  return { title: String(data.title), h1: String(data.h1), description: String(data.description), lead: String(data.lead), updated, content };
}
