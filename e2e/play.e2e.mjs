// 색 게임 3종을 실제 Chrome에서 끝까지 풀어 본다: 오늘의 문제 → 결과 → 새로 고침 후 유지 → 허브 상태·연속 기록 → 공유 문구.
// 콘솔 오류 0, POST·PUT·PATCH 0(기록은 브라우저에만).  실행: npm run build 후 npx serve out -l 4173 을 띄워 두고 node e2e/play.e2e.mjs
import { chromium } from "playwright-core";

const SITE = (process.env.SITE ?? "http://localhost:4173").replace(/\/$/, "");
let failures = 0;
const check = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) failures++;
};

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: SITE });
const page = await ctx.newPage();
const errors = [];
const writes = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("request", (r) => ["POST", "PUT", "PATCH"].includes(r.method()) && !r.url().includes("/cdn-cgi/") && writes.push(r.url()));

const root = (slug) => page.locator(`[data-game-root="${slug}"]`);
async function openGame(slug) {
  await page.goto(`${SITE}/ko/play/${slug}/`, { waitUntil: "load" });
  await root(slug).waitFor();
  await page.waitForFunction((s) => document.querySelector(`[data-game-root="${s}"]`)?.getAttribute("data-ready") === "1", slug);
}

// ---- 색 섞기: 숫자 칸에 정답 HSL을 넣고 제출 → 100점, 끝남
await openGame("color-mix");
const [h, s, l] = (await root("color-mix").getAttribute("data-answer")).split(",");
await page.fill('input[name="h-num"]', h);
await page.fill('input[name="s-num"]', s);
await page.fill('input[name="l-num"]', l);
await page.click('[data-action="submit"]');
await page.locator('[data-result]').waitFor();
check((await root("color-mix").getAttribute("data-finished")) === "1", "색 섞기: 정답이면 첫 시도에 끝남");
check((await page.locator("[data-result]").innerText()).includes("100"), "색 섞기: 100점 표시");
const shareMix = await page.locator("[data-share]").innerText();
const n = Number(await root("color-mix").getAttribute("data-n"));
check(shareMix.includes(`#${n}`) && shareMix.includes("/ko/play/color-mix/"), `색 섞기: 공유 문구에 번호(#${n})와 주소`);
await page.reload({ waitUntil: "load" });
await page.waitForFunction(() => document.querySelector('[data-game-root="color-mix"]')?.getAttribute("data-ready") === "1");
check((await root("color-mix").getAttribute("data-finished")) === "1", "색 섞기: 새로 고쳐도 끝난 상태 유지");
check((await page.locator('[data-action="submit"]').count()) === 0, "색 섞기: 끝난 뒤에는 오늘 문제 제출 버튼이 없음");

// ---- HEX 맞히기: 잘못된 입력은 기회를 쓰지 않음, 틀린 답 1번 → 정답
await openGame("hex-guess");
const answer = await root("hex-guess").getAttribute("data-answer");
await page.fill('input[name="hex"]', "3a7");
await page.click('[data-action="guess"]');
check((await page.locator("[data-guess-row]").count()) === 0, "HEX: 3자리 입력은 기회를 쓰지 않음");
const wrong = answer === "000000" ? "FFFFFF" : "000000";
await page.fill('input[name="hex"]', `#${wrong.toLowerCase()}`);
await page.click('[data-action="guess"]');
check((await page.locator("[data-guess-row]").count()) === 1, "HEX: '#'·소문자 입력은 받아들임");
await page.fill('input[name="hex"]', answer);
await page.press('input[name="hex"]', "Enter");
await page.locator("[data-result]").waitFor();
check((await root("hex-guess").getAttribute("data-finished")) === "1", "HEX: 2번째에 맞히고 끝남");
const shareHex = await page.locator("[data-share]").innerText();
check(shareHex.includes("2/6") && !shareHex.toUpperCase().includes(answer), "HEX: 공유 문구에 2/6, 정답 코드는 없음");

// ---- 그라데이션 정렬: 키보드만으로 풀기
await openGame("gradient-sort");
for (let pos = 1; pos <= 10; pos++) {
  const order = (await root("gradient-sort").getAttribute("data-order")).split(",").map(Number);
  if (order[pos] === pos) continue;
  const from = order.indexOf(pos);
  await page.locator(`[data-tile-pos="${pos}"]`).focus();
  await page.keyboard.press("Space");
  for (let k = pos; k < from; k++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
}
await page.locator("[data-result]").waitFor({ timeout: 5000 });
check((await root("gradient-sort").getAttribute("data-finished")) === "1", "그라데이션: 키보드만으로 완성");
check(/최소/.test(await page.locator("[data-result]").innerText()), "그라데이션: 최소 횟수 표시");

// ---- 사진 속 색 찾기: 정답 좌표를 화면 크기에 맞춰 누름, 한 번 누른 뒤 새로 고침 → 2번째 색부터
async function tapTarget(k) {
  const targets = (await root("photo-color").getAttribute("data-targets")).split(";").map((p) => p.split(",").map(Number));
  const img = page.locator("[data-photo]");
  await img.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-game-root="photo-color"]')?.getAttribute("data-pixels") === "1");
  const box = await img.boundingBox();
  const natural = await img.evaluate((el) => el.naturalWidth);
  const [x, y] = targets[k];
  await page.mouse.click(box.x + ((x + 0.5) * box.width) / natural, box.y + ((y + 0.5) * box.width) / natural);
}
await openGame("photo-color");
await tapTarget(0);
await page.waitForFunction(() => document.querySelector('[data-game-root="photo-color"]')?.getAttribute("data-step") === "1");
await page.reload({ waitUntil: "load" });
await page.waitForFunction(() => document.querySelector('[data-game-root="photo-color"]')?.getAttribute("data-ready") === "1");
check((await root("photo-color").getAttribute("data-step")) === "1", "사진: 새로 고쳐도 2번째 색부터");
await tapTarget(1);
await page.waitForFunction(() => document.querySelector('[data-game-root="photo-color"]')?.getAttribute("data-step") === "2");
await tapTarget(2);
await page.locator("[data-result]").waitFor();
const photoTotal = Number(await root("photo-color").getAttribute("data-total"));
check(photoTotal >= 270, `사진: 정답 위치를 누르면 거의 만점 (${photoTotal}/300)`);
check((await page.locator("[data-photo-credit]").innerText()).includes("CC0"), "사진: 출처·라이선스 표시");

// ---- 도트 빈칸 채우기: 2문제 맞히고 새로 고침 → 3번째부터, 5/5
async function answerPixel() {
  const idx = await root("pixel-fill").getAttribute("data-answer-index");
  await page.click(`[data-choice="${idx}"]`);
  const next = page.locator('[data-action="next"]');
  if (await next.count()) await next.click();
}
await openGame("pixel-fill");
await answerPixel();
await answerPixel();
await page.reload({ waitUntil: "load" });
await page.waitForFunction(() => document.querySelector('[data-game-root="pixel-fill"]')?.getAttribute("data-ready") === "1");
check((await root("pixel-fill").getAttribute("data-q")) === "2", "도트: 새로 고쳐도 3번째 그림부터");
for (let i = 0; i < 3; i++) await answerPixel();
await page.locator("[data-result]").waitFor();
check((await page.locator("[data-result]").innerText()).includes("5/5"), "도트: 5/5 맞힘");
check((await page.locator("[data-pixel-credit]").innerText()).includes("Kenney"), "도트: 출처 표시");

// ---- 허브: 다섯 게임 끝, 연속 1일
await page.goto(`${SITE}/ko/play/`, { waitUntil: "load" });
await page.locator('[data-hub] [data-streak]').waitFor();
check((await page.locator('[data-hub] [data-done="1"]').count()) === 5, "허브: 다섯 게임 모두 끝남 표시");
check((await page.locator("[data-hub] [data-streak]").getAttribute("data-streak")) === "1", "허브: 연속 1일");

// ---- 연습 모드는 기록을 바꾸지 않음
await openGame("hex-guess");
await page.click('[data-action="practice"]');
await page.waitForFunction(() => document.querySelector('[data-game-root="hex-guess"]')?.getAttribute("data-practice") === "1");
const before = await page.evaluate(() => localStorage.getItem("anypic.play.v1"));
const pAnswer = await root("hex-guess").getAttribute("data-answer");
await page.fill('input[name="hex"]', pAnswer);
await page.click('[data-action="guess"]');
await page.locator("[data-result]").waitFor();
const after = await page.evaluate(() => localStorage.getItem("anypic.play.v1"));
check(before === after, "연습: 저장된 기록이 그대로");

// ---- 영어 페이지도 열림
await page.goto(`${SITE}/en/play/gradient-sort/`, { waitUntil: "load" });
check((await page.locator("h1").innerText()).includes("Gradient Sort"), "영어 게임 페이지");

// ---- 저장값이 깨져 있어도 페이지가 죽지 않고 새 판으로 시작 (최종 검토 Important #3)
await page.goto(`${SITE}/ko/play/`, { waitUntil: "load" });
await page.evaluate((num) => {
  const bad = { results: { "gradient-sort": { [num]: { score: 3, detail: "{broken", finishedAt: "x" } } }, inProgress: { "hex-guess": { n: num, state: { guesses: "nope" } } } };
  localStorage.setItem("anypic.play.v1", JSON.stringify(bad));
}, n);
await openGame("gradient-sort");
check((await root("gradient-sort").getAttribute("data-finished")) === "0", "깨진 결과 기록: 그라데이션이 새 판으로 열림");
await openGame("hex-guess");
check((await page.locator("[data-guess-row]").count()) === 0, "깨진 진행 기록: HEX가 새 판으로 열림");
check((await page.locator('input[name="hex"]').getAttribute("aria-label"))?.length > 0, "HEX 입력칸에 접근성 이름");

// ---- 기기 날짜가 1번 문제 날짜보다 이르면 미리보기(기록 안 함) (최종 검토 Important #1)
const early = await browser.newContext();
await early.clock.setFixedTime(new Date(2026, 10, 29, 12, 0));
const ep = await early.newPage();
ep.on("pageerror", (e) => errors.push(String(e)));
await ep.goto(`${SITE}/ko/play/hex-guess/`, { waitUntil: "load" });
await ep.waitForFunction(() => document.querySelector('[data-game-root="hex-guess"]')?.getAttribute("data-ready") === "1");
check((await ep.locator('[data-game-root="hex-guess"]').getAttribute("data-practice")) === "1", "기준일 전: 연습(미리보기)로 열림");
await ep.fill('input[name="hex"]', await ep.locator('[data-game-root="hex-guess"]').getAttribute("data-answer"));
await ep.click('[data-action="guess"]');
await ep.locator("[data-result]").waitFor();
check((await ep.evaluate(() => localStorage.getItem("anypic.play.v1"))) === null, "기준일 전: 끝내도 기록이 남지 않음");
await early.close();

check(errors.length === 0, `콘솔 오류 없음 ${errors.length ? JSON.stringify(errors.slice(0, 3)) : ""}`);
check(writes.length === 0, `POST·PUT·PATCH 없음 ${writes.length ? JSON.stringify(writes.slice(0, 3)) : ""}`);
await browser.close();
console.log(failures ? `\n${failures}개 실패` : "\n모두 통과");
process.exit(failures ? 1 : 0);
