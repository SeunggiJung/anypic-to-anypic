/**
 * 2차 색 게임(사진 속 색 찾기, 도트 빈칸 채우기) 재료와 730일 출제표를 만든다.
 * 실행(로컬 전용, CI 빌드에서는 돌리지 않음 — 결과 JSON·이미지를 커밋한다):
 *   npx jiti scripts/build-play-assets.ts <photo-pool 폴더> <pixel-pool 폴더>
 * - photo-pool: Openverse CC0 사진 + provenance.json(use: true만 사용)
 * - pixel-pool: Kenney CC0 묶음(압축 푼 폴더들)
 * 출제표가 이미 있으면 오늘 이전 번호의 항목은 그대로 두고 이후만 다시 만든다(과거 기록·공유 문구 보호).
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { deltaE2000, hexToRgb, oklchToRgb, rgbToHex, rgbToOklab, type RGB } from "../lib/play/color";
import { hashString, mulberry32, puzzleNumber } from "../lib/play/daily";

const [photoPool, pixelPool] = process.argv.slice(2);
if (!photoPool || !pixelPool) throw new Error("usage: build-play-assets.ts <photo-pool> <pixel-pool>");
const ROOT = process.cwd();
const DATA = path.join(ROOT, "lib/play/data");
const PUB_PHOTOS = path.join(ROOT, "public/images/play/photos");
const PUB_PIXELS = path.join(ROOT, "public/images/play/pixels");
const DAYS = 730;
for (const d of [DATA, PUB_PHOTOS, PUB_PIXELS]) fs.mkdirSync(d, { recursive: true });

const chroma = (c: RGB) => {
  const l = rgbToOklab(c);
  return Math.hypot(l.a, l.b);
};

function mean(data: Buffer, w: number, h: number, x: number, y: number, r: number): { c: RGB; sd: number } {
  let n = 0, R = 0, G = 0, B = 0, sq = 0;
  for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++)
    for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
      const i = (yy * w + xx) * 3;
      R += data[i]; G += data[i + 1]; B += data[i + 2]; n++;
    }
  const c = { r: R / n, g: G / n, b: B / n };
  for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++)
    for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
      const i = (yy * w + xx) * 3;
      sq += (data[i] - c.r) ** 2 + (data[i + 1] - c.g) ** 2 + (data[i + 2] - c.b) ** 2;
    }
  return { c: { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) }, sd: Math.sqrt(sq / (3 * n)) };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function buildPhotos() {
  const prov = JSON.parse(fs.readFileSync(path.join(photoPool, "provenance.json"), "utf8")) as Array<Record<string, unknown>>;
  const out = [];
  for (const p of prov.filter((x) => x.use === true && x.license === "cc0")) {
    const id = String(p.openverse_id);
    const webp = await sharp(path.join(photoPool, String(p.file))).rotate().resize(960, 960, { fit: "inside" }).webp({ quality: 82 }).toBuffer();
    const { data, info } = await sharp(webp).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const pts: Array<{ x: number; y: number; hex: string; c: RGB; ch: number }> = [];
    for (let y = 16; y < info.height - 16; y += 20)
      for (let x = 16; x < info.width - 16; x += 20) {
        const m = mean(data, info.width, info.height, x, y, 2);
        const area = mean(data, info.width, info.height, x, y, 6);
        if (area.sd > 14) continue; // 주변이 고른 곳만 (조금 빗나가도 비슷한 색)
        const ch = chroma(m.c);
        if (ch < 0.04) continue; // 회색 계열 제외
        pts.push({ x, y, hex: rgbToHex(m.c), c: m.c, ch });
      }
    const rand = mulberry32(hashString(`photo:${id}`));
    const ordered = shuffle(pts, rand).sort((a, b) => b.ch - a.ch);
    const picked: typeof pts = [];
    for (const q of ordered) {
      if (picked.length >= 9) break;
      if (picked.every((s) => deltaE2000(s.c, q.c) >= 15)) picked.push(q);
    }
    if (picked.length < 3) {
      console.log("skip photo (too few distinct colors)", id);
      continue;
    }
    fs.writeFileSync(path.join(PUB_PHOTOS, `${id}.webp`), webp);
    out.push({
      id,
      file: `/images/play/photos/${id}.webp`,
      width: info.width,
      height: info.height,
      title: String(p.title ?? "Untitled"),
      creator: String(p.creator ?? "Unknown"),
      landing: String(p.landing),
      candidates: picked.map(({ x, y, hex }) => ({ x, y, hex })),
    });
  }
  return out;
}

async function buildTiles() {
  const files: string[] = [];
  (function walk(d: string) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.png$/i.test(f) && /[\\/](Tiles|Characters)[\\/]/i.test(p)) files.push(p);
    }
  })(pixelPool);
  const out = [];
  for (const f of files.sort()) {
    const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (info.width > 18 || info.width !== info.height) continue;
    const counts = new Map<string, number>();
    let semi = false;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a > 0 && a < 255) semi = true;
      if (a === 255) {
        const hex = rgbToHex({ r: data[i], g: data[i + 1], b: data[i + 2] });
        counts.set(hex, (counts.get(hex) ?? 0) + 1);
      }
    }
    const palette = [...counts.entries()].map(([hex, count]) => ({ hex, count })).sort((a, b) => b.count - a.count);
    if (semi || palette.length < 4 || palette.filter((p) => p.count >= 6).length < 3) continue;
    const pack = path.relative(pixelPool, f).split(/[\\/]/)[0].replace(/^kenney_/, "");
    const id = `${pack}-${path.basename(f, ".png")}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    // 다시 인코딩해 gAMA 같은 색 보정 정보를 뺀다(브라우저마다 색을 다르게 읽으면 빈칸이 드러남)
    await sharp(f).png({ compressionLevel: 9 }).toFile(path.join(PUB_PIXELS, `${id}.png`));
    out.push({ id, file: `/images/play/pixels/${id}.png`, size: info.width, palette });
  }
  return out;
}

function makeChoices(answerHex: string, palette: string[], rand: () => number): string[] | null {
  const a = hexToRgb(answerHex);
  const lab = rgbToOklab(a);
  const C = Math.hypot(lab.a, lab.b);
  const h = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  const wrong: string[] = [];
  for (let t = 0; t < 600 && wrong.length < 3; t++) {
    const sign = () => (rand() < 0.5 ? -1 : 1);
    const cand = rgbToHex(oklchToRgb(lab.L + sign() * (0.02 + rand() * 0.1), Math.max(0, C + sign() * rand() * 0.06), h + sign() * (4 + rand() * 30)));
    if (cand === answerHex || palette.includes(cand) || wrong.includes(cand)) continue;
    const d = deltaE2000(hexToRgb(cand), a);
    if (d < 6 || d > 20) continue;
    if (wrong.some((w) => deltaE2000(hexToRgb(w), hexToRgb(cand)) < 5)) continue;
    wrong.push(cand);
  }
  return wrong.length === 3 ? shuffle([answerHex, ...wrong], rand) : null;
}

type Target = { x: number; y: number; hex: string };
type Entry = { photo: string; targets: Target[]; tiles: Array<{ tile: string; color: number; choices: string[] }> };

async function main() {
  const photos = await buildPhotos();
  const tiles = await buildTiles();
  const schedFile = path.join(DATA, "schedule.json");
  const old: Entry[] = fs.existsSync(schedFile) ? JSON.parse(fs.readFileSync(schedFile, "utf8")) : [];
  // 오늘과 내일까지 보존: 날짜가 앞선 시간대의 사람은 이미 내일 문제를 풀고 있을 수 있다
  const keepUntil = puzzleNumber(new Date()) + 1;
  const photoIds = new Set(photos.map((p) => p.id));
  const tileIds = new Set(tiles.map((t) => t.id));
  const photoOrder = shuffle(photos.map((p) => p.id), mulberry32(hashString("photo-order:v1")));

  const schedule: Entry[] = [];
  for (let n = 1; n <= DAYS; n++) {
    const prev = old[n - 1];
    if (n <= keepUntil && prev) {
      // 지난 문제는 좌표·색을 그대로 저장해 두었으므로 재료를 다시 만들어도 바뀌지 않는다
      if (photoIds.has(prev.photo) && prev.tiles.every((t) => tileIds.has(t.tile)) && prev.targets.every((t) => typeof t === "object")) {
        schedule.push(prev);
        continue;
      }
      console.warn(`warning: past puzzle #${n} rewritten (photo or tile left the pool, or old format)`);
    }
    const rand = mulberry32(hashString(`schedule:v1:${n}`));
    const photo = photos.find((p) => p.id === photoOrder[(n - 1) % photoOrder.length])!;
    const targets = shuffle([...photo.candidates], rand).slice(0, 3);
    const dayTiles: Entry["tiles"] = [];
    const used = new Set<string>();
    while (dayTiles.length < 5) {
      const t = tiles[Math.floor(rand() * tiles.length)];
      if (used.has(t.id)) continue;
      const opaque = t.palette.reduce((sum, x) => sum + x.count, 0);
      // 6픽셀 이상 쓰였지만 그림의 35% 이하인 색만 숨긴다(주변 픽셀이 힌트가 되도록)
      const options = t.palette.map((p, i) => ({ p, i })).filter(({ p }) => p.count >= 6 && p.count / opaque <= 0.35);
      if (options.length === 0) continue;
      const { p, i } = options[Math.floor(rand() * options.length)];
      const choices = makeChoices(p.hex, t.palette.map((x) => x.hex), rand);
      if (!choices) continue;
      used.add(t.id);
      dayTiles.push({ tile: t.id, color: i, choices });
    }
    schedule.push({ photo: photo.id, targets, tiles: dayTiles });
  }
  fs.writeFileSync(path.join(DATA, "photos.json"), JSON.stringify(photos, null, 1));
  fs.writeFileSync(path.join(DATA, "tiles.json"), JSON.stringify(tiles));
  fs.writeFileSync(schedFile, JSON.stringify(schedule));
  // 브라우저는 그날 문제만 받는다: public/play-data/<번호>.json (사진 정보·목표 좌표, 타일 팔레트·보기)
  const DAY_DIR = path.join(ROOT, "public/play-data");
  fs.rmSync(DAY_DIR, { recursive: true, force: true });
  fs.mkdirSync(DAY_DIR, { recursive: true });
  const photoById = new Map(photos.map((p) => [p.id, p]));
  const tileById = new Map(tiles.map((t) => [t.id, t]));
  schedule.forEach((e, k) => {
    const p = photoById.get(e.photo)!;
    const day = {
      n: k + 1,
      photo: { id: p.id, file: p.file, width: p.width, height: p.height, title: p.title, creator: p.creator, landing: p.landing, targets: e.targets },
      tiles: e.tiles.map((q) => {
        const t = tileById.get(q.tile)!;
        return { id: t.id, file: t.file, size: t.size, palette: t.palette.map((x) => x.hex), color: q.color, choices: q.choices };
      }),
    };
    fs.writeFileSync(path.join(DAY_DIR, `${k + 1}.json`), JSON.stringify(day));
  });
  console.log(`photos ${photos.length}, tiles ${tiles.length}, schedule ${schedule.length} (kept ${Math.min(keepUntil, old.length)})`);
}

main();
