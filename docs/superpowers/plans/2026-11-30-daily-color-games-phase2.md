# Daily Color Games Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Photo Color Hunt (`photo-color`) and Pixel Fill (`pixel-fill`) to `/play/` using CC0 photos and Kenney CC0 tiles, driven by a committed 730-day schedule.

**Architecture:** `scripts/build-play-assets.mjs` (run locally with the asset folders as args) writes WebP photos, tile PNGs and `lib/play/data/{photos,tiles,schedule}.json`; runtime reads the schedule only. New logic in `lib/play/{schedule,photoColor,pixelFill}.ts`, UI in `components/play/{PhotoColor,PixelFill}.tsx`, explainers in `content/play/<lang>/`.

**Tech Stack:** Next.js 16 static export, sharp 0.35.5 (devDependency, script only), vitest, playwright-core.

**Spec:** `docs/superpowers/specs/2026-11-30-daily-color-games-phase2-design.md` (phase 1 spec/plan for shared rules)

## Global Constraints

- Same daily rules as phase 1 (epoch 2026-11-30 = #1, preview before epoch, `anypic.play.v1`, `safeJson`, practice not saved, no POST).
- Schedule covers puzzles 1–730; beyond that index `(n−1) mod 730`. Regeneration keeps entries for puzzles already past.
- Photo targets: candidates per photo pairwise ΔE00 ≥ 15, ≤ 9 per photo, computed from the final WebP. Score per target = `colorMixScore(ΔE00)` of the 5×5 mean at the tap in 960px image coordinates.
- Pixel Fill: 5 tiles/day, no duplicate tile in a day; hidden color used by ≥ 6 px; 4 choices, wrong ones ΔE00 6–20 from answer, ≥ 5 from each other, none equal to another tile color.
- Only `use: true` photos from provenance; credit line under the photo (title · creator · CC0 · link); "Pixel art: Kenney (CC0)".
- No camera originals or EXIF in `public/`; WebP written without metadata.

## Review Focus

- Tap on a scaled/letterboxed photo on mobile maps to the right 960px coordinate — e2e taps at the stored answer coordinate through the scaled element.
- 5×5 sampling at image edges (clamped) — unit test `meanAt` at corners.
- Puzzle beyond 730 wraps instead of crashing — unit test `scheduleEntry(731)`.
- Canvas read of the WebP is same-origin (no tainted canvas) — e2e asserts a score appears.
- Reload mid-game (photo target 2 of 3, pixel question 3 of 5) restores — e2e reload step.

---

### Task 1: Asset script and generated data
**Files:** Create `scripts/build-play-assets.mjs`, `lib/play/data/photos.json`, `lib/play/data/tiles.json`, `lib/play/data/schedule.json`, `public/images/play/photos/*.webp`, `public/images/play/pixels/*.png`; Test `lib/play/assets.test.ts`.
**Produces:** `photos.json`: `Array<{ id: string; file: string; width: number; height: number; title: string; creator: string; landing: string; candidates: Array<{ x: number; y: number; hex: string }> }>`; `tiles.json`: `Array<{ id: string; file: string; size: number; palette: Array<{ hex: string; count: number }> }>`; `schedule.json`: `Array<{ photo: string; targets: [number, number, number]; tiles: Array<{ tile: string; color: number; choices: string[] }> }>` (choices are hex incl. answer, shuffled).
- [ ] Step 1: tests — 730 entries; each `targets` indexes distinct candidates of an existing photo with pairwise ΔE00 ≥ 15; tiles per day distinct, `color` hex count ≥ 6, choices length 4 contain the answer once, wrong ΔE00 in [6,20], pairwise ≥ 5, none equal to another palette color of that tile; every referenced file exists under `public/`; photos all `use: true` provenance.
- [ ] Step 2: run → FAIL (files missing). Step 3: write script (args: photoPool, pixelPool, out repo; keeps past entries if schedule exists, "today" = puzzleNumber(now)), run it. Step 4: PASS. Step 5: commit (data + images + script + package.json).

### Task 2: Runtime logic
**Files:** Create `lib/play/schedule.ts` (`scheduleEntry(n): ScheduleEntry`, `getPhoto(id)`, `getTile(id)`), `lib/play/photoColor.ts` (`meanAt(data: Uint8ClampedArray, w: number, h: number, x: number, y: number, r=2): RGB` clamped; `photoTargets(entry): Array<{ hex; x; y }>`), `lib/play/pixelFill.ts` (`PIXEL_QUESTIONS = 5`, `pixelEmoji(correct: boolean)`); extend `lib/play/games.ts` (`GameSlug` + `GAMES` + remove `UPCOMING`); Test `lib/play/phase2.test.ts`.
- [ ] Step 1 tests: `scheduleEntry(1)` deterministic, `scheduleEntry(731)` equals `scheduleEntry(1)`; `meanAt` on a 3×3 checker at (0,0) averages only in-bounds pixels; `GAME_SLUGS` has 5 slugs; `photoTargets(scheduleEntry(1))` returns 3 with hex. Step 2 FAIL → 3 implement → 4 PASS → 5 commit.

### Task 3: Components, pages, content, hub, e2e
**Files:** Create `components/play/PhotoColor.tsx`, `components/play/PixelFill.tsx`, `content/play/{ko,en}/{photo-color,pixel-fill}.mdx`; Modify `app/[lang]/play/[game]/page.tsx` (map 5 slugs), `components/play/Hub.tsx` (no upcoming cards; result text for new games), `components/play/strings.ts`, `content/play/{ko,en}/hub.mdx` (no "coming" sentence), `lib/playContent.test.ts` (PLAY_PAGES auto from GAME_SLUGS), `e2e/play.e2e.mjs`.
- Root data attributes as phase 1: `data-game-root`, `data-ready`, `data-n`, `data-finished`, `data-practice`; photo: `data-targets="x,y;x,y;x,y"` (960px coords) and `data-step`; pixel: `data-answer-index` for the current question.
- [ ] Step 1: extend e2e: photo-color — tap each target via its coordinate scaled to the rendered `<img>` box → result total ≥ 270, reload mid-game (after 1 tap) restores step 2; pixel-fill — answer 2 right then reload, continue, finish 5/5; hub shows 5 done; no console errors/POST. Step 2: run on current build → FAIL. Step 3: implement. Step 4: build + serve + e2e PASS, `npm test`. Step 5: commit.

### Task 4: Verify and ship
- [ ] lint, tsc, test, build, seo:audit, full e2e; mobile screenshots of both games; HANDOFF (schedule expiry 2028-11-28, how to regenerate, asset folders); final review; fixes; push; live check `/ko/play/photo-color/` 200.
