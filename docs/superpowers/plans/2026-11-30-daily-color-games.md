# Daily Color Games (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `/{ko,en}/play/` with three daily color games (color-mix, hex-guess, gradient-sort), local records, streaks and share text.

**Architecture:** Pure logic in `lib/play/*` (date→puzzle, PRNG, color math, per-game rules, storage) with vitest; client components in `components/play/*`; pages reuse a `PlayPage` shell modeled on `components/ToolPage.tsx` with MDX explainers in `content/play/<lang>/<slug>.mdx`.

**Tech Stack:** Next.js 16 static export, React client components, next-mdx-remote, vitest, playwright-core e2e.

**Spec:** `docs/superpowers/specs/2026-11-30-daily-color-games-design.md`

## Global Constraints

- Puzzle epoch `2026-12-01` = #1, player's local date; earlier local dates clamp to #1. Never change after launch.
- Seed = `hash("<slug>:<n>")` → mulberry32. Slugs exactly `color-mix`, `hex-guess`, `gradient-sort` (phase 2 reserves `photo-color`, `pixel-fill`).
- One storage key `anypic.play.v1`; every read/write in try/catch; game works with storage throwing.
- Practice rounds never touch records or streak.
- Ads: `AdSenseScript` + `AdSlot` only after the article; nothing inside/right under the game.
- No network requests from games (no POST); records never leave the browser.
- Korean MDX: no `**`; English: no "we/I" subject. Title + " | AnyPicToAnyPic" ≤ 70, description 50–170.

## Review Focus

- Storage disabled/throwing (private mode): game playable, no crash — test in Task 2 (`storage` with throwing stub).
- Reload mid-game restores in-progress state for today's puzzle and doesn't allow replaying a finished one — Task 2 storage test + e2e reload step in Task 6.
- Device date before epoch / across midnight: `puzzleNumber` clamps to 1; open page keeps its puzzle — Task 1 tests.
- HEX input junk (lowercase, `#` prefix, 3-digit, non-hex chars): normalized or rejected without consuming a try — Task 3 test `parseHexGuess`.
- Gradient sort: keyboard-only completion possible — Task 5 e2e with keyboard.

---

### Task 1: Core logic — dates, PRNG, color math, scoring

**Files:**
- Create: `lib/play/daily.ts`, `lib/play/color.ts`, `lib/play/games.ts`
- Test: `lib/play/daily.test.ts`, `lib/play/color.test.ts`

**Interfaces — Produces:**
- `PLAY_EPOCH = "2026-12-01"`; `puzzleNumber(d: Date): number` (local date, clamp ≥1); `msUntilNextPuzzle(d: Date): number`; `seedFor(slug: GameSlug, n: number): number`; `mulberry32(seed: number): () => number`; `localDayKey(d: Date): string` ("YYYY-MM-DD").
- `type RGB = {r:number;g:number;b:number}` (0–255); `hexToRgb(h: string): RGB`; `rgbToHex(c: RGB): string` ("#RRGGBB" uppercase); `hslToRgb(h:number,s:number,l:number): RGB` (s,l 0–100); `rgbToHsl(c): {h,s,l}`; `rgbToOklab(c): {L,a,b}`; `oklabToRgb(lab): RGB` (clamped); `oklchToRgb(L,C,h): RGB`; `deltaE2000(a: RGB, b: RGB): number`.
- `lib/play/games.ts`: `type GameSlug = "color-mix" | "hex-guess" | "gradient-sort"`; `GAMES: Array<{slug, phase: 1, name: Record<Locale,string>, summary: Record<Locale,string>}>` plus `UPCOMING` (photo-color, pixel-fill) with names only.

- [ ] Step 1: tests — `puzzleNumber(new Date(2026,11,1,0,0))===1`, `(2026,11,1,23,59)===1`, `(2026,11,2,0,0)===2`, `(2026,10,30)===1` (clamp), `(2027,0,1)===32`; `mulberry32(seedFor("hex-guess",5))` yields same first 3 numbers twice and differs from `"color-mix"`; `msUntilNextPuzzle(new Date(2026,11,1,23,0))===3600000`. Color: `rgbToHex(hexToRgb("#3a7bd5"))==="#3A7BD5"`; `hslToRgb(0,100,50)` → `#FF0000`; OKLab round trip within 1 per channel for 50 random colors; `deltaE2000` matches Sharma 2005 pairs 1, 7, 17 to 4 decimals (convert the Lab pairs via a test-only Lab→RGB? No: expose `deltaE2000Lab(lab1, lab2)` and test that; `deltaE2000` wraps it via sRGB→Lab D65).
- [ ] Step 2: `npx vitest run lib/play` → FAIL (modules missing).
- [ ] Step 3: implement. CIELAB from sRGB (D65, 2°). `deltaE2000Lab` per Sharma et al. 2005.
- [ ] Step 4: tests PASS. Step 5: commit.

### Task 2: Records and streak storage

**Files:** Create `lib/play/storage.ts`, Test `lib/play/storage.test.ts`

**Interfaces — Produces:**
- `type GameResult = { score: number | null; detail: string; finishedAt: string }` (`score` null = failed, used by hex-guess X).
- `interface PlayStore { results: Partial<Record<GameSlug, Record<number, GameResult>>>; inProgress: Partial<Record<GameSlug, { n: number; state: unknown }>> }`
- `loadStore(storage?: Storage | null): PlayStore` (never throws; default empty); `saveResult(slug, n, r, storage?)`; `saveProgress(slug, n, state, storage?)`; `loadProgress<T>(slug, n, storage?): T | null` (null if n differs); `getResult(slug, n, storage?)`; `streak(store: PlayStore, today: number): number` (consecutive puzzle numbers ending at today, or today−1 if today has nothing yet, where ≥1 game finished).
- [ ] Step 1: tests — round trip with an in-memory Storage stub; throwing stub: `loadStore` returns empty and `saveResult` doesn't throw; corrupt JSON → empty; `loadProgress` for an older n returns null; `streak`: finished on 3,4,5 & today 5 → 3; today 6 with nothing yet → 3; gap at 4 → 1; failed hex (score null) counts.
- [ ] Step 2 FAIL → Step 3 implement (key `anypic.play.v1`, default `globalThis.localStorage` inside try) → Step 4 PASS → Step 5 commit.

### Task 3: Game rules — color-mix, hex-guess, gradient-sort

**Files:** Create `lib/play/colorMix.ts`, `lib/play/hexGuess.ts`, `lib/play/gradientSort.ts`; Tests next to them.

**Interfaces — Produces:**
- colorMix: `colorMixTarget(rand: () => number): {h,s,l}` (S 25–90, L 25–75); `colorMixScore(dE: number): number` = clamp(round(100 − 2·dE),0,100); `colorMixEmoji(score): "🟩"|"🟨"|"🟥"` (≥90, ≥70, else); `MAX_TRIES = 3`.
- hexGuess: `hexTarget(rand): string`; `parseHexGuess(input: string): string | null` (trim, optional `#`, case-insensitive, 6 hex digits only; 3-digit → null); `judgeHex(guess: string, answer: string): Array<{ status: "exact"|"near"|"far"; dir: "up"|"down"|null }>` (near = |diff| ≤ 2; dir up = answer digit larger); `MAX_GUESSES = 6`; `hexShareRow(judge): string` (🟩🟨⬜).
- gradientSort: `TILES = 12`; `gradientEnds(rand): [RGB, RGB]` (OKLCH, |ΔL| ≥ 0.25, adjacent interpolated tiles ΔE00 ≥ 3); `gradientTiles(a, b): RGB[]` (OKLab linear, length 12); `shuffleMiddle(rand, n=12): number[]` (permutation with index 0 and 11 fixed, ≤2 middle tiles in place); `isSolved(order: number[]): boolean`; `minSwaps(order): number` (n − cycles).
- [ ] Step 1 tests: score(0)=100, score(5)=90, score(60)=0; emoji thresholds; `parseHexGuess(" #3a7bd5 ")==="3A7BD5"`, `("3a7")===null`, `("3a7bdz")===null`; `judgeHex("3A7BD5","3A7BD5")` all exact; `judgeHex("000000","2F0A00")` → [near up? (0 vs 2 → near, up), far up, exact, far up, exact, exact]; for 30 seeds `gradientEnds` satisfies ΔL and adjacent ΔE00 ≥ 3; `shuffleMiddle` keeps 0/11, ≤2 fixed middle, deterministic per seed; `minSwaps([0,2,1,3,…,11])===1`; `isSolved` identity true.
- [ ] Step 2 FAIL → 3 implement → 4 PASS → 5 commit.

### Task 4: Shell, hub, routes, i18n, nav, sitemap, privacy

**Files:**
- Create: `components/play/PlayPage.tsx` (server shell: breadcrumb Home/Play/name, H1, lead, `children`, MDX article, `AdSlot`, other games), `components/play/ShareBox.tsx`, `components/play/NextGame.tsx` (client), `components/play/Hub.tsx` (client: today status per game, streak, countdown), `lib/playContent.ts` (`getPlayContent(lang, slug | "hub")` same shape/validation as `lib/formatContent.ts`), `content/play/{ko,en}/{hub,color-mix,hex-guess,gradient-sort}.mdx`, `app/[lang]/play/page.tsx`, `app/[lang]/play/[game]/page.tsx` (static params LOCALES × phase-1 slugs, `dynamicParams=false`, renders the game component by slug).
- Modify: `lib/i18n/messages/{ko,en}.ts` (`nav.play`, `play.*` UI strings), `components/Header.tsx` + `components/Footer.tsx` (Play link), `app/[lang]/page.tsx` (home section linking to hub, after tools section), `app/sitemap.ts` (hub 0.7 + 3 games 0.7), `content/pages/{ko,en}/privacy.mdx` (browser-storage bullet adds game records, never sent), `lib/pages.ts` `POLICY_DATE` → 2026-11-30.
- Test: `lib/playContent.test.ts` (front matter, length limits as in formatContent.test.ts, ≥3 FAQ, ko no `**`, sentence overlap between game pages < 25%).
- [ ] Step 1 test → Step 2 FAIL → Step 3 implement with placeholder game components that render "loading" → Step 4 PASS + `npx tsc --noEmit` + `npm run build` → Step 5 commit.

### Task 5: The three game components

**Files:** Create `components/play/ColorMix.tsx`, `components/play/HexGuess.tsx`, `components/play/GradientSort.tsx`; wire into `app/[lang]/play/[game]/page.tsx`.

**Interfaces — Consumes:** Tasks 1–3 functions, Task 2 storage, `ShareBox`, `NextGame`.
- Each: computes `n = puzzleNumber(new Date())` once on mount (client only; render a skeleton during SSR to avoid hydration mismatch), restores `loadProgress`, saves progress after each move, on finish `saveResult` and shows result + ShareBox + NextGame + "practice" button (practice = `mulberry32(Date.now())`, no saving).
- Expose for e2e only via `data-*` attributes: `data-answer` (hex / target hex / solved order) on the game root — acceptable because the answer is derivable from the page anyway.
- Accessibility: sliders are `<input type="range">` with labels; hex keypad buttons; gradient tiles are buttons with aria-label "tile N", arrow keys move focus, Space selects/swaps.
- [ ] Step 1: write `e2e/play.e2e.mjs`: for each game open `/ko/play/<slug>/`, read `data-answer`, solve (color-mix: set sliders via keyboard/`fill` to target HSL; hex: type answer; gradient: keyboard swaps toward sorted), assert result visible, reload → finished state persists, hub shows 3 done + streak 1, share text contains `#<n>` and site URL, console errors 0, POST requests 0. Add to `e2e/run-all.mjs`.
- [ ] Step 2: run it against current build → FAIL (placeholders).
- [ ] Step 3: implement components.
- [ ] Step 4: `npm run build`, serve `out` on 4173, `node e2e/play.e2e.mjs` → PASS.
- [ ] Step 5: commit.

### Task 6: Full verification and ship

- [ ] `npm run lint && npx tsc --noEmit && npm test && npm run build && npm run seo:audit` → pass; `npm run e2e` (server on 4173, no AdSense env) → 7 suites PASS.
- [ ] Screenshot hub + each game (ko, mobile 390px and desktop) and look at them.
- [ ] HANDOFF.md: games shipped, epoch rule, AdSense console exclusion of `/play/` after approval, phase-2 material plan.
- [ ] Commit, final whole-branch review, fixes, `git push origin main`, live check `/ko/play/` 200.
