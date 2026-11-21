import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { INDEXABLE_PAIRS, PAIRS, REMOVED_PAIR_SLUGS, removedPairTarget } from "../../seo/pairs";
import { INLINE_LINK, type PairContent } from "../../seo/pairLogic";
import { TOOLS } from "../../tools";
import { FORMATS } from "../../formats";
import { LOCALES } from "../config";
import { buildPairContent } from "../pairContent";
import { PAIR_NOTES as NOTES_EN } from "./en/pairNotes";
import { PAIR_NOTES as NOTES_KO } from "./ko/pairNotes";

/** 본문으로 읽히는 모든 문장 (표 칸·링크 표기는 빼고) */
function bodyText(c: PairContent): string[] {
  const m = c.measured;
  return [
    ...c.purpose,
    ...(c.callout ? [c.callout.body] : []),
    ...c.watchOut,
    m.input,
    m.settings,
    m.takeaway,
    m.note,
    ...c.sections.flatMap((s) => s.body),
    ...c.faq.map((f) => f.a),
    ...c.links.map((l) => l.note),
  ].map((s) => s.replace(INLINE_LINK, "$1"));
}

function sentences(c: PairContent): Set<string> {
  return new Set(
    bodyText(c)
      .join(" ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.length > 15),
  );
}

/** 문장·링크 목록에서 쓰인 사이트 내부 경로 */
function internalLinks(c: PairContent): string[] {
  const out = c.links.map((l) => l.href);
  for (const s of JSON.stringify(c).matchAll(INLINE_LINK)) out.push(s[2]);
  return out;
}

describe("랜딩 페이지 조합", () => {
  it("검색 수요가 확실한 8개만 남는다 (AVIF 출력·같은 형식 없음)", () => {
    expect(PAIRS).toHaveLength(8);
    expect(new Set(PAIRS.map((p) => p.slug)).size).toBe(8);
    expect(PAIRS.some((p) => p.to === "avif")).toBe(false);
    expect(PAIRS.some((p) => p.from === p.to)).toBe(false);
    expect(INDEXABLE_PAIRS).toEqual(PAIRS);
  });

  it("없앤 조합은 모두 public/_redirects에서 ko·en, 슬래시 유무 모두 301로 보낸다", () => {
    const redirects = fs.readFileSync(path.join(process.cwd(), "public", "_redirects"), "utf8");
    const rules = new Set(redirects.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")));
    expect(REMOVED_PAIR_SLUGS).toHaveLength(63 - 8);
    for (const lang of LOCALES) {
      for (const slug of REMOVED_PAIR_SLUGS) {
        const to = `/${lang}${removedPairTarget(slug)}`;
        expect(rules.has(`/${lang}/${slug}/ ${to} 301`), slug).toBe(true);
        expect(rules.has(`/${lang}/${slug} ${to} 301`), slug).toBe(true);
      }
      // 남긴 조합은 리다이렉트되면 안 된다
      for (const p of PAIRS) expect(redirects.includes(`/${lang}/${p.slug}/ `), p.slug).toBe(false);
    }
  });

  it("직접 쓴 본문이 남긴 조합과 정확히 같은 키로 모든 언어에 있고, 측정 표의 모양이 언어끼리 같다", () => {
    const slugs = PAIRS.map((p) => p.slug).sort();
    expect(Object.keys(NOTES_KO).sort()).toEqual(slugs);
    expect(Object.keys(NOTES_EN).sort()).toEqual(slugs);
    for (const s of slugs) {
      const ko = NOTES_KO[s as keyof typeof NOTES_KO];
      const en = NOTES_EN[s as keyof typeof NOTES_EN];
      expect(en.watchOut.length, s).toBe(ko.watchOut.length);
      expect(en.faq.length, s).toBe(ko.faq.length);
      expect(en.links.map((l) => l.href), s).toEqual(ko.links.map((l) => l.href));
      expect(en.measured.tables.map((t) => [t.head.length, t.rows.length]), s).toEqual(
        ko.measured.tables.map((t) => [t.head.length, t.rows.length]),
      );
      expect(en.measured.image?.src, s).toBe(ko.measured.image?.src);
    }
  });
});

for (const lang of LOCALES) {
  describe(`조합별 콘텐츠 [${lang}]`, () => {
    const contents = PAIRS.map((p) => ({ pair: p, c: buildPairContent(lang, p) }));

    it("제목·설명·H1이 모두 고유하다", () => {
      for (const key of ["title", "description", "h1"] as const) {
        expect(new Set(contents.map((x) => x.c[key])).size).toBe(contents.length);
      }
    });

    it("구성요소: 목적 문단, 주의 3~5개, 측정 블록, 조합 전용 FAQ 3~4개, 도구·글 링크", () => {
      for (const { pair, c } of contents) {
        expect(c.purpose.length, pair.slug).toBeGreaterThanOrEqual(1);
        expect(c.watchOut.length, pair.slug).toBeGreaterThanOrEqual(3);
        expect(c.watchOut.length, pair.slug).toBeLessThanOrEqual(5);
        expect(c.faq.length, pair.slug).toBeGreaterThanOrEqual(3);
        expect(c.faq.length, pair.slug).toBeLessThanOrEqual(4);
        expect(c.links.length, pair.slug).toBeGreaterThanOrEqual(2);
        const m = c.measured;
        expect(m.tables.length, pair.slug).toBeGreaterThanOrEqual(1);
        for (const t of m.tables) {
          expect(t.rows.length, pair.slug).toBeGreaterThanOrEqual(2);
          for (const r of t.rows) expect(r.length, `${pair.slug} ${t.caption}`).toBe(t.head.length);
        }
        for (const s of [m.input, m.settings, m.takeaway, m.note]) expect(s.length, pair.slug).toBeGreaterThan(20);
        expect(c.title.length, pair.slug).toBeLessThanOrEqual(lang === "ko" ? 45 : 70);
      }
    });

    it("템플릿 값이 비어 새어 나오지 않는다", () => {
      for (const { pair, c } of contents) {
        expect(JSON.stringify(c), pair.slug).not.toMatch(/undefined|NaN|null|\[object|\$\{/);
      }
    });

    it("영어 페이지에 한글이 섞이지 않고, 운영자를 we/I 주어로 쓰지 않는다", () => {
      if (lang !== "en") return;
      for (const { pair, c } of contents) {
        const text = JSON.stringify(c);
        expect(text, pair.slug).not.toMatch(/[가-힣]/);
        // FAQ 질문은 방문자 목소리("I converted…")라 제외하고, 운영자가 말하는 본문만 본다
        expect(bodyText(c).join(" "), pair.slug).not.toMatch(/\b(we|We|I|our|Our)\b/);
      }
    });

    it("본문에 '서버로 전송되지 않는다' 같은 반복 문구를 넣지 않는다 (변환기 UI가 이미 말한다)", () => {
      for (const { pair, c } of contents) {
        expect(bodyText(c).join(" "), pair.slug).not.toMatch(/서버로 전송|never (leave|sent|uploaded)|not uploaded/i);
      }
    });

    it("HEIC를 'JPG의 절반'이라고 하지 않는다 (가이드 실측: 같은 PSNR에서 약 37~39% 작음)", () => {
      for (const { pair, c } of contents) {
        expect(JSON.stringify(c), pair.slug).not.toMatch(/절반|\bhalf\b/i);
      }
    });

    it("내부 링크가 실제로 있는 조합·도구·가이드·형식·이미지를 가리킨다", () => {
      const pairSlugs = new Set(PAIRS.map((p) => p.slug));
      const toolSlugs = new Set(TOOLS.map((t) => t.slug));
      for (const { pair, c } of contents) {
        for (const href of internalLinks(c)) {
          let m: RegExpMatchArray | null;
          if ((m = href.match(/^\/guides\/([a-z0-9-]+)\/$/))) {
            expect(fs.existsSync(path.join(process.cwd(), "content", "guides", lang, `${m[1]}.mdx`)), `${pair.slug} → ${href}`).toBe(true);
          } else if ((m = href.match(/^\/tools\/([a-z0-9-]+)\/$/))) {
            expect(toolSlugs.has(m[1] as never), `${pair.slug} → ${href}`).toBe(true);
          } else if ((m = href.match(/^\/formats\/#([a-z]+)$/))) {
            expect(m[1] in FORMATS, `${pair.slug} → ${href}`).toBe(true);
          } else if ((m = href.match(/^\/([a-z]+-to-[a-z]+)\/$/))) {
            expect(pairSlugs.has(m[1]), `${pair.slug} → ${href}`).toBe(true);
            expect(m[1], "자기 자신으로 가는 링크").not.toBe(pair.slug);
          } else {
            throw new Error(`알 수 없는 내부 링크: ${pair.slug} → ${href}`);
          }
        }
        const img = c.measured.image;
        if (img) {
          expect(fs.existsSync(path.join(process.cwd(), "public", img.src)), img.src).toBe(true);
          expect(img.alt.length, img.src).toBeGreaterThan(40);
        }
      }
    });

    it("조합 페이지끼리 문장이 거의 겹치지 않는다 (가장 많이 겹치는 두 페이지도 25% 미만)", () => {
      const sets = contents.map((x) => sentences(x.c));
      let worst = { score: 0, a: "", b: "" };
      for (let i = 0; i < sets.length; i++) {
        for (let j = i + 1; j < sets.length; j++) {
          const inter = [...sets[i]].filter((s) => sets[j].has(s)).length;
          const score = inter / Math.min(sets[i].size, sets[j].size);
          if (score >= worst.score) worst = { score, a: contents[i].pair.slug, b: contents[j].pair.slug };
        }
      }
      console.log(`[${lang}] 가장 유사한 두 페이지: ${worst.a} / ${worst.b} — ${(worst.score * 100).toFixed(1)}%`);
      expect(worst.score).toBeLessThan(0.25);
    });
  });
}
