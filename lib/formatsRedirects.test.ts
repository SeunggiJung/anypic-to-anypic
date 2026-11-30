import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FORMAT_DETAIL_IDS, FORMAT_IDS } from "./formats";
import { LOCALES } from "./i18n/config";

describe("형식 설명 페이지 통합 리다이렉트", () => {
  const redirects = fs.readFileSync(path.join(process.cwd(), "public", "_redirects"), "utf8");
  const rules = redirects
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  // 검색 노출이 "what is heic file" 류라 전용 가이드가 더 맞는 목적지 (2026-11-30 Search Console 근거)
  const DEDICATED: Partial<Record<string, string>> = { heic: "guides/what-is-heic/" };

  it("옛 /<lang>/formats/<id>/ 주소는 슬래시 유무 모두 /<lang>/formats/#<id>(또는 전용 가이드)로 301", () => {
    const set = new Set(rules);
    let count = 0;
    for (const lang of LOCALES) {
      for (const id of FORMAT_IDS) {
        if ((FORMAT_DETAIL_IDS as readonly string[]).includes(id)) continue;
        const to = DEDICATED[id] ? `/${lang}/${DEDICATED[id]}` : `/${lang}/formats/#${id}`;
        expect(set.has(`/${lang}/formats/${id}/ ${to} 301`), `${lang}/${id}/`).toBe(true);
        expect(set.has(`/${lang}/formats/${id} ${to} 301`), `${lang}/${id}`).toBe(true);
        count += 2;
      }
    }
    expect(count).toBe(LOCALES.length * (FORMAT_IDS.length - FORMAT_DETAIL_IDS.length) * 2);
  });

  it("상세 페이지가 있는 형식(/<lang>/formats/<id>)은 리다이렉트하지 않는다 (슬래시 유무 모두)", () => {
    for (const lang of LOCALES) {
      for (const id of FORMAT_DETAIL_IDS) {
        expect(rules.some((r) => r.startsWith(`/${lang}/formats/${id}/ `) || r.startsWith(`/${lang}/formats/${id} `)), `${lang}/${id}`).toBe(false);
      }
    }
  });

  it("상세 페이지가 없는 형식은 그대로 리다이렉트된다 (HEIC는 가이드, PNG는 #png)", () => {
    for (const lang of LOCALES) {
      expect(rules).toContain(`/${lang}/formats/heic/ /${lang}/guides/what-is-heic/ 301`);
      expect(rules).toContain(`/${lang}/formats/png /${lang}/formats/#png 301`);
    }
  });

  it("통합 페이지 /<lang>/formats/ 자체는 리다이렉트하지 않는다", () => {
    for (const lang of LOCALES) {
      expect(rules.some((r) => r.startsWith(`/${lang}/formats/ `) || r.startsWith(`/${lang}/formats `))).toBe(false);
    }
  });
});
