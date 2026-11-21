// 작업별 도구 5개(/tools/…)를 실제 Chrome에서 돌려 본다: 파일 넣기 → 결과 → 내려받기 → 파일 형식 확인, 콘솔 오류 없음.
// 실행: npm run build 후 npx serve out -l 4173 을 띄워 두고  node e2e/tools.e2e.mjs
import { chromium } from "playwright-core";
import sharp from "sharp";
import { unzipSync } from "../node_modules/fflate/esm/browser.js";
import fs from "node:fs";

const SITE = (process.env.SITE ?? "http://localhost:4173").replace(/\/$/, "");
let failures = 0;
const check = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) failures++;
};
const magic = (buf) => {
  const b = Buffer.from(buf);
  if (b[0] === 0x89 && b[1] === 0x50) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP") return "webp";
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return "ico";
  if (b[0] === 0x50 && b[1] === 0x4b) return "zip";
  return "?";
};

// ---- 테스트 파일 (모두 여기서 만든다) ----
// 잡음이 많은 큰 사진 비슷한 이미지: 목표 용량 압축이 실제로 줄여야 하도록
const noisy = Buffer.alloc(1600 * 1200 * 3);
for (let i = 0; i < noisy.length; i++) noisy[i] = (i * 2654435761) >>> 24;
const bigJpg = await sharp(noisy, { raw: { width: 1600, height: 1200, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
// GPS가 든 JPEG
const gpsJpg = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#4080c0" } })
  .jpeg()
  .withExif({
    IFD0: { Make: "TestCam", Model: "E2E-1" },
    IFD3: { GPSLatitudeRef: "N", GPSLatitude: "37/1 33/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "126/1 58/1 0/1" },
  })
  .toBuffer();
// 로고 비슷한 투명 PNG
const logo = await sharp(
  Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="100" fill="#e33"/><rect x="88" y="88" width="80" height="80" fill="#fff"/></svg>'),
).png().toBuffer();
// 16×16 도트 (4색)
const px = Buffer.alloc(16 * 16 * 4);
for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
  const i = (y * 16 + x) * 4;
  const c = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]][((x >> 2) + (y >> 2)) % 4];
  px.set([...c, x === 0 && y === 0 ? 0 : 255], i);
}
const sprite = await sharp(px, { raw: { width: 16, height: 16, channels: 4 } }).png().toBuffer();
// 4×2칸 스프라이트 시트 (칸 32×32)
const sheet = await sharp({ create: { width: 128, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(
    Array.from({ length: 8 }, (_, k) => ({
      input: { create: { width: 20, height: 20, channels: 4, background: { r: 30 * k, g: 200, b: 100, alpha: 1 } } },
      left: (k % 4) * 32 + 6,
      top: Math.floor(k / 4) * 32 + 6,
    })),
  )
  .png()
  .toBuffer();

const browser = await chromium.launch({ channel: "chrome", headless: true });

async function open(path) {
  const ctx = await browser.newContext({ acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const requests = [];
  // GET·HEAD(Next 링크 미리 불러오기)는 데이터를 보내지 않는다. 파일을 실어 보낼 수 있는 요청만 센다.
  page.on("request", (r) => ["POST", "PUT", "PATCH"].includes(r.method()) && requests.push(`${r.method()} ${r.url()}`));
  const res = await page.goto(SITE + path);
  check(res?.status() === 200, `${path} 열림`);
  return { page, ctx, errors, requests };
}
async function download(page, button) {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), button.click()]);
  return { name: dl.suggestedFilename(), buf: fs.readFileSync(await dl.path()) };
}
function finish(t, label) {
  check(t.errors.length === 0, `${label}: 콘솔 오류 없음 ${t.errors.join(" | ")}`);
  check(t.requests.length === 0, `${label}: 파일을 보내는 요청 없음 ${t.requests.join(" | ")}`);
  return t.ctx.close();
}

// 1) 목표 용량 압축 (기본 목표 그대로, JPG)
{
  const t = await open("/ko/tools/compress-to-size/");
  await t.page.locator("input[type=file]").setInputFiles({ name: "big.jpg", mimeType: "image/jpeg", buffer: bigJpg });
  const btn = t.page.getByRole("button", { name: /^받기|big.*받기/ }).first();
  await btn.waitFor({ timeout: 60000 });
  const text = await t.page.locator("main").innerText();
  const { buf } = await download(t.page, btn);
  const m = text.match(/목표\s*([\d,]+)\s*KB/);
  const target = m ? Number(m[1].replace(/,/g, "")) * 1000 : 200000;
  check(magic(buf) === "jpg" && buf.length <= target && buf.length < bigJpg.length, `압축: ${bigJpg.length}B → ${buf.length}B (목표 ${target}B 이하, JPG)`);
  await finish(t, "압축");
}

// 2) EXIF 보기·지우기
{
  const t = await open("/ko/tools/exif-viewer/");
  await t.page.locator("input[type=file]").setInputFiles({ name: "gps.jpg", mimeType: "image/jpeg", buffer: gpsJpg });
  await t.page.getByText("TestCam").first().waitFor({ timeout: 20000 });
  const text = await t.page.locator("main").innerText();
  check(/위치/.test(text) && /37\.55/.test(text) && /126\.96/.test(text), "EXIF: GPS 경고와 좌표(37.55, 126.96) 표시");
  const strip = t.page.getByRole("button", { name: /지우기|제거/ }).first();
  await strip.click();
  const dlBtn = t.page.getByRole("button", { name: /gps.*받기|^받기/ }).first();
  await dlBtn.waitFor({ timeout: 20000 });
  const { buf } = await download(t.page, dlBtn);
  const meta = await sharp(buf).metadata();
  check(magic(buf) === "jpg" && !meta.exif, `EXIF: 내려받은 JPG에 EXIF 없음 (${gpsJpg.length}B → ${buf.length}B)`);
  await finish(t, "EXIF");
}

// 3) 파비콘
{
  const t = await open("/ko/tools/favicon-generator/");
  await t.page.locator("input[type=file]").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo });
  const zipBtn = t.page.getByRole("button", { name: "ZIP으로 모두 받기" });
  await zipBtn.waitFor({ timeout: 20000 });
  const { buf } = await download(t.page, zipBtn);
  const files = unzipSync(new Uint8Array(buf));
  const names = Object.keys(files).sort();
  check(["apple-touch-icon.png", "favicon.ico", "icon-192.png", "icon-512.png", "site.webmanifest"].every((n) => names.includes(n)), `파비콘 ZIP: ${names.join(", ")}`);
  const ico = Buffer.from(files["favicon.ico"] ?? []);
  check(magic(ico) === "ico" && ico.readUInt16LE(4) >= 3, `favicon.ico에 크기 ${ico.length ? ico.readUInt16LE(4) : 0}개`);
  const m192 = await sharp(Buffer.from(files["icon-192.png"])).metadata();
  check(m192.width === 192 && m192.height === 192, "icon-192.png가 192×192");
  const { buf: icoOnly } = await download(t.page, t.page.getByRole("button", { name: "favicon.ico만 받기" }));
  check(magic(icoOnly) === "ico", "favicon.ico만 받기");
  await finish(t, "파비콘");
}

// 4) 도트 키우기 (기본 배율)
{
  const t = await open("/ko/tools/pixel-art-upscale/");
  await t.page.locator("input[type=file]").setInputFiles({ name: "sprite.png", mimeType: "image/png", buffer: sprite });
  const btn = t.page.getByRole("button", { name: /PNG 저장/ }).first();
  await btn.waitFor({ timeout: 20000 });
  const { buf } = await download(t.page, btn);
  const { data, info } = await sharp(buf).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const f = info.width / 16;
  let exact = Number.isInteger(f) && f >= 2 && info.height === 16 * f;
  if (exact) {
    for (let y = 0; y < info.height && exact; y++) for (let x = 0; x < info.width; x++) {
      const s = (Math.floor(y / f) * 16 + Math.floor(x / f)) * 4, d = (y * info.width + x) * 4;
      // 완전히 투명한 픽셀은 색 값이 의미 없다(브라우저가 0으로 바꿀 수 있음): 알파만 비교
      const same = px[s + 3] === 0 ? data[d + 3] === 0 : data[d] === px[s] && data[d + 1] === px[s + 1] && data[d + 2] === px[s + 2] && data[d + 3] === px[s + 3];
      if (!same) { console.log("  다른 픽셀", x, y, [...data.slice(d, d + 4)], [...px.slice(s, s + 4)]); exact = false; break; }
    }
  }
  check(exact, `도트: 16×16 → ${info.width}×${info.height}, 모든 픽셀이 원본과 정확히 같음(보간 없음)`);
  check(/4/.test(await t.page.locator("main").innerText()), "도트: 팔레트 표시");
  await finish(t, "도트");
}

// 5) 스프라이트 시트 자르기 (칸 32×32)
{
  const t = await open("/ko/tools/sprite-sheet/");
  await t.page.locator("input[type=file]").setInputFiles({ name: "sheet.png", mimeType: "image/png", buffer: sheet });
  await t.page.waitForTimeout(500);
  const nums = t.page.locator("input[type=number]");
  // 첫 두 숫자 칸이 칸 너비·높이라고 가정하지 않고, 라벨로 찾는다
  const w = t.page.getByLabel(/칸 (너비|가로)|너비/).first();
  const h = t.page.getByLabel(/칸 (높이|세로)|높이/).first();
  if (await w.count()) { await w.fill("32"); await h.fill("32"); } else { await nums.nth(0).fill("32"); await nums.nth(1).fill("32"); }
  const btn = t.page.getByRole("button", { name: /프레임 \d+개 ZIP/ });
  await btn.waitFor({ timeout: 20000 });
  const label = await btn.innerText();
  const { buf } = await download(t.page, btn);
  const files = Object.keys(unzipSync(new Uint8Array(buf)));
  check(files.length === 8 && files.every((n) => n.endsWith(".png")), `스프라이트: ${label} → PNG ${files.length}개`);
  const first = await sharp(Buffer.from(unzipSync(new Uint8Array(buf))[files.sort()[0]])).metadata();
  check(first.width === 32 && first.height === 32, `스프라이트: 프레임 크기 ${first.width}×${first.height}`);
  await finish(t, "스프라이트");
}

// 6) 영어 도구 페이지에 한글이 없다
for (const slug of ["compress-to-size", "exif-viewer", "favicon-generator", "pixel-art-upscale", "sprite-sheet"]) {
  const t = await open(`/en/tools/${slug}/`);
  const text = await t.page.locator("main").innerText();
  check(!/[가-힣]/.test(text), `/en/tools/${slug}/ 본문에 한글 없음`);
  await finish(t, `en ${slug}`);
}

await browser.close();
console.log(failures ? `\n${failures}개 실패` : "\n모두 통과");
process.exit(failures ? 1 : 0);
