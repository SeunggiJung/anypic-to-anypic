import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FORMAT_IDS } from "./formats";
import { LOCALES } from "./i18n/config";

describe("형식 설명 페이지 통합 리다이렉트", () => {
  const redirects = fs.readFileSync(path.join(process.cwd(), "public", "_redirects"), "utf8");
  const rules = redirects
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  it("옛 /<lang>/formats/<id>/ 주소는 슬래시 유무 모두 /<lang>/formats/#<id>로 301", () => {
    const set = new Set(rules);
    let count = 0;
    for (const lang of LOCALES) {
      for (const id of FORMAT_IDS) {
        const to = `/${lang}/formats/#${id}`;
        expect(set.has(`/${lang}/formats/${id}/ ${to} 301`), `${lang}/${id}/`).toBe(true);
        expect(set.has(`/${lang}/formats/${id} ${to} 301`), `${lang}/${id}`).toBe(true);
        count += 2;
      }
    }
    expect(count).toBe(LOCALES.length * FORMAT_IDS.length * 2);
  });

  it("통합 페이지 /<lang>/formats/ 자체는 리다이렉트하지 않는다", () => {
    for (const lang of LOCALES) {
      expect(rules.some((r) => r.startsWith(`/${lang}/formats/ `) || r.startsWith(`/${lang}/formats `))).toBe(false);
    }
  });
});
