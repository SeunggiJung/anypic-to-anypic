import { describe, expect, it } from "vitest";
import { LOCALES } from "./i18n/config";
import { GAME_SLUGS } from "./play/games";
import { PLAY_PAGES, getPlayContent } from "./playContent";

function sentences(text: string): Set<string> {
  const prose = text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^\s*(\||#|!\[|- \[)/.test(l))
    .join(" ");
  return new Set(prose.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 15));
}

describe("게임 페이지 원고", () => {
  it("허브 + 1차 게임 3개", () => expect([...PLAY_PAGES]).toEqual(["hub", ...GAME_SLUGS]));

  for (const lang of LOCALES) {
    for (const page of PLAY_PAGES) {
      it(`${lang}/${page}: front matter와 길이 기준`, () => {
        const c = getPlayContent(lang, page);
        for (const k of ["title", "h1", "description", "lead", "updated", "content"] as const) expect(c[k].length, k).toBeGreaterThan(0);
        expect(c.title.length).toBeLessThanOrEqual(70 - " | AnyPicToAnyPic".length);
        expect(c.description.length).toBeGreaterThanOrEqual(50);
        expect(c.description.length).toBeLessThanOrEqual(170);
      });

      it(`${lang}/${page}: FAQ 3개 이상`, () => {
        const faq = getPlayContent(lang, page).content.split(/^## (?:FAQ|자주 묻는 질문)\s*$/m)[1];
        expect(faq, "FAQ 제목").toBeDefined();
        expect((faq.split(/^## /m)[0].match(/^### /gm) ?? []).length).toBeGreaterThanOrEqual(3);
      });
    }

    it(`${lang}: 페이지끼리 문장 겹침 25% 미만`, () => {
      const sets = PLAY_PAGES.map((p) => sentences(getPlayContent(lang, p).content));
      for (let i = 0; i < sets.length; i++)
        for (let j = 0; j < sets.length; j++) {
          if (i === j) continue;
          let n = 0;
          for (const s of sets[i]) if (sets[j].has(s)) n++;
          expect(n / sets[i].size, `${PLAY_PAGES[i]}↔${PLAY_PAGES[j]}`).toBeLessThan(0.25);
        }
    });
  }

  it("한국어 원고에 ** 없음", () => {
    for (const p of PLAY_PAGES) expect(getPlayContent("ko", p).content.includes("**"), p).toBe(false);
  });
});
