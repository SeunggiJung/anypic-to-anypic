import { describe, expect, it } from "vitest";
import { FORMATS_PAGE as PAGE_EN } from "../app/[lang]/formats/text.en";
import { FORMATS_PAGE as PAGE_KO } from "../app/[lang]/formats/text.ko";
import { getFormatContent } from "./formatContent";
import { FORMAT_DETAIL_IDS } from "./formats";
import { LOCALES, type Locale } from "./i18n/config";

/** 본문 문장 집합 (표·제목·그림·링크 목록 줄은 빼고, 15자 넘는 문장만) */
function sentences(text: string): Set<string> {
  const prose = text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^\s*(\||#|!\[|- \[)/.test(l))
    .join(" ");
  return new Set(prose.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 15));
}

function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const s of a) if (b.has(s)) n++;
  return a.size ? n / a.size : 0;
}

const HUB: Record<Locale, typeof PAGE_EN> = { en: PAGE_EN, ko: PAGE_KO };

describe("형식별 상세 페이지 원고", () => {
  it("상세 페이지는 BMP·TIFF·AVIF·ICO·SVG 다섯 개", () => {
    expect([...FORMAT_DETAIL_IDS]).toEqual(["bmp", "tiff", "avif", "ico", "svg"]);
  });

  for (const lang of LOCALES) {
    describe(lang, () => {
      for (const id of FORMAT_DETAIL_IDS) {
        it(`${id}: front matter가 모두 있고 제목·설명 길이가 seo:audit 기준 안 (제목+" | AnyPicToAnyPic" ≤ 70, 설명 50~170)`, () => {
          const c = getFormatContent(lang, id);
          for (const k of ["title", "h1", "description", "lead", "updated", "content"] as const) expect(c[k].length, k).toBeGreaterThan(0);
          expect(c.title.length).toBeLessThanOrEqual(70 - " | AnyPicToAnyPic".length);
          expect(c.description.length).toBeGreaterThanOrEqual(50);
          expect(c.description.length).toBeLessThanOrEqual(170);
        });

        it(`${id}: FAQ 질문이 3개 이상`, () => {
          const body = getFormatContent(lang, id).content;
          const faq = body.split(/^## (?:FAQ|자주 묻는 질문)\s*$/m)[1];
          expect(faq, "FAQ 제목").toBeDefined();
          const qs = faq.split(/^## /m)[0].match(/^### /gm) ?? [];
          expect(qs.length).toBeGreaterThanOrEqual(3);
        });

        it(`${id}: /formats/ 섹션과 문장이 25% 미만으로 겹친다`, () => {
          const mine = sentences(getFormatContent(lang, id).content);
          const hub = sentences(HUB[lang].sections[id].body.join(" "));
          expect(overlap(mine, hub)).toBeLessThan(0.25);
        });
      }

      it("상세 페이지끼리 문장이 25% 미만으로 겹친다", () => {
        const sets = FORMAT_DETAIL_IDS.map((id) => sentences(getFormatContent(lang, id).content));
        for (let i = 0; i < sets.length; i++)
          for (let j = 0; j < sets.length; j++) if (i !== j) expect(overlap(sets[i], sets[j]), `${FORMAT_DETAIL_IDS[i]}↔${FORMAT_DETAIL_IDS[j]}`).toBeLessThan(0.25);
      });
    });
  }

  it("한국어 원고에는 ** 강조를 쓰지 않는다 (조사가 붙으면 깨짐)", () => {
    for (const id of FORMAT_DETAIL_IDS) expect(getFormatContent("ko", id).content.includes("**"), id).toBe(false);
  });

  // 최종 검토에서 나온 사실 오류가 다시 들어오지 않게 (2026-11-30)
  it("사실 오류 회귀 방지: ICO 역사·BMP '가장 오래된'·ICO 다섯 배·LZW 예측기·55% 반올림", () => {
    const all = (id: "bmp" | "tiff" | "ico") => LOCALES.map((l) => getFormatContent(l, id).content + getFormatContent(l, id).lead).join("\n");
    expect(all("ico")).not.toMatch(/Windows 1\.0|윈도우 1\.0/);
    expect(all("bmp")).not.toMatch(/Windows' oldest image format\.|가장 오래된 이미지 형식입니다/);
    expect(all("ico")).not.toMatch(/multiplies the file by five or more,|다섯 배 넘게 커지고,/);
    expect(all("tiff")).not.toMatch(/LZW with a predictor is the most widely readable|가장 많은 프로그램에서 열리는 무손실 방식은 예측기를 켠 LZW/);
    expect(all("bmp")).not.toMatch(/\| 55% \||BMP의 55% 크기|was 55% of/);
  });
});
