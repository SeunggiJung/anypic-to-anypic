# Format Detail Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring back `/{ko,en}/formats/{bmp,tiff,avif,ico,svg}/` as standalone pages with original prose and first-hand measurements.

**Architecture:** MDX manuscripts in `content/formats/<lang>/<id>.mdx` loaded by `lib/formatContent.ts`, rendered by a new static route `app/[lang]/formats/[format]/page.tsx` with a facts table from `lib/formats.ts`. The 20 redirect lines for these ids are removed; sitemap and the `/formats/` hub link to the pages.

**Tech Stack:** Next.js 16 static export, next-mdx-remote, gray-matter, vitest; measurements with sharp / Pillow in the session scratchpad.

**Spec:** `docs/superpowers/specs/2026-11-30-format-detail-pages-design.md`

## Global Constraints

- Detail ids exactly `["bmp","tiff","avif","ico","svg"]`; HEIC keeps its 301 to `/guides/what-is-heic/`; other ids keep `/formats/#id`.
- No operator real name anywhere. No claim that contradicts "files never leave the browser".
- Every number in the prose comes from a measurement run in this task set (or an existing measured page, cited), and the method is stated in the page.
- Sentence overlap between any two detail pages, and between a detail page and its `/formats/` section, < 25%.
- Images are synthetic or from `public/images/guides/test-photos.jpg`; say so in the page. No camera originals from `e2e/samples/self/` in `public/`.
- English prose: no "we/I" subject. Korean: plain 합니다체, no `**` inside JSX text (use `<strong>`).
- Title ≤ 60 chars before the ` | AnyPicToAnyPic` suffix (seo:audit limit).

## Review Focus

- `/en/formats/heic/` still 301s to the guide and `/en/formats/png/` still 301s to `#png` after the redirect edit — covered by the redirect test in Task 3.
- Trailing-slash-less `/en/formats/bmp` must not 301 to `#bmp` (old rule removed for both forms) — Task 3 test.
- Hub anchors `/formats/#bmp` keep working (section ids unchanged) — Task 3 keeps ids; seo:audit link check.
- Korean page renders `<strong>` not literal `**` — Task 3 test greps built HTML.
- A detail page missing in one locale breaks the build — Task 3 test asserts both locales exist for all 5 ids.

---

### Task 1: Measurements and figures

**Files:**
- Create (scratchpad, not repo): `measure/formats-*.py|mjs`, `measure/results.json`
- Create: `public/images/formats/{bmp,tiff,avif,ico,svg}-*.png` (1–2 per format, ko/en variants only if the figure has text)

- [ ] **Step 1:** Write and run measurement scripts for the spec's per-format topics (BMP sizes by resolution and bit depth vs PNG/JPG; TIFF none/LZW/ZIP/JPEG ± predictor + multipage; AVIF effort time/size, quality/PSNR, 4:2:0 vs 4:4:4 on red text; ICO BMP-vs-PNG payload per size and combos; SVG raw/minified/gzip, PNG render sizes, trace size by color count). Record tool versions.
- [ ] **Step 2:** Render the figures (zoomed comparisons / small charts as PNG). Check each visually.
- [ ] **Step 3:** Save `results.json`; every number later used in prose must appear there.

### Task 2: Manuscripts (10 MDX files)

**Files:**
- Create: `content/formats/{ko,en}/{bmp,tiff,avif,ico,svg}.mdx`

**Interfaces:**
- Produces: front matter `title, h1, description, lead, updated: 2026-11-30`; body uses `##` sections ending with `## 자주 묻는 질문` / `## FAQ` (3–4 `###` questions) and `## 관련` / `## Related` links (`/formats/`, tools, guides, pairs that exist).

- [ ] **Step 1:** Write the 5 English pages from `results.json` (first paragraph answers "what is a X file", facts not repeated from the facts table, measurement section with method line, where it opens, when to use/avoid, common problems, FAQ).
- [ ] **Step 2:** Write the 5 Korean pages (same facts, natural Korean, not a line-by-line translation).
- [ ] **Step 3:** Cross-check each number against `results.json`.

### Task 3: Route, loader, redirects, sitemap, hub links, tests

**Files:**
- Modify: `lib/formats.ts` (add `export const FORMAT_DETAIL_IDS = ["bmp","tiff","avif","ico","svg"] as const satisfies readonly FormatId[]`)
- Create: `lib/formatContent.ts` — `getFormatContent(lang: Locale, id: FormatDetailId): ToolContent`-shaped `{title,h1,description,lead,updated,content}` (same validation as `lib/toolContent.ts`)
- Create: `app/[lang]/formats/[format]/page.tsx` — `dynamicParams=false`, `generateStaticParams` = LOCALES × FORMAT_DETAIL_IDS, metadata via `pageMetadata(lang, \`/formats/${id}/\`, {title, description, type: "article"})`; layout: breadcrumb (Home / formats index h1 / h1), H1+lead, facts table, `<Mdx>`, updated line, `AdSenseScript` + `AdSlot name="content"`, links to the other 4 detail pages; BreadcrumbList + Article JSON-LD.
- Modify: `public/_redirects` (delete 20 lines for the 5 ids)
- Modify: `app/sitemap.ts` (add 5 paths, priority 0.6, lastModified per locale)
- Modify: `app/[lang]/formats/page.tsx` (in each detail format's section and table row, a "자세히 / More about X" link to `/formats/<id>/`)
- Modify: `lib/i18n/messages/{ko,en}.ts` (labels for facts table / "more" link if not already present)
- Test: `lib/formatsRedirects.test.ts`, new `lib/formatContent.test.ts`

- [ ] **Step 1: Failing tests**
  - `formatsRedirects.test.ts`: for detail ids, `rules.some(r => r.startsWith(\`/${lang}/formats/${id}\`))` is false; non-detail ids keep the current expectation (HEIC → guide).
  - `formatContent.test.ts`: for every locale × detail id, `getFormatContent` returns non-empty fields, `title.length <= 60`, body contains an FAQ heading with ≥3 `### `; sentence overlap (reuse the splitter from `lib/i18n/content/pairContent.test.ts`, extract to a shared helper if needed) between any two detail pages of a locale and against `FORMATS_PAGE.sections[id].body` is < 0.25; Korean bodies contain no `**`.
- [ ] **Step 2:** Run `npx vitest run lib/formatsRedirects.test.ts lib/formatContent.test.ts` → FAIL.
- [ ] **Step 3:** Implement the files above.
- [ ] **Step 4:** Run the two tests → PASS; run `npx next typegen` if the route type is missing.
- [ ] **Step 5:** Full check: `npm run lint && npx tsc --noEmit && npm test && npm run build && npm run seo:audit` → all pass, sitemap 82 URLs.
- [ ] **Step 6:** Commit.

### Task 4: Ship

- [ ] **Step 1:** `npm run e2e` (build without AdSense env) → pass.
- [ ] **Step 2:** Update HANDOFF.md (pages added, redirects removed, ask user to request indexing for the 10 URLs).
- [ ] **Step 3:** Commit, `git push origin main`, then confirm live: `curl -sI https://anypictoanypic.com/en/formats/bmp/` → 200, `/en/formats/png/` → 301 `#png`.
