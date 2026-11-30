# HANDOFF — AnyPicToAnyPic 인수인계

> 새 세션에서 이 프로젝트를 이어받는 Claude(또는 사람)를 위한 문서입니다. **이 파일 → CLAUDE.md → README.md** 순서로 읽으면 됩니다.
> 마지막 갱신: **2026-11-30**. 상태가 바뀌면 이 파일을 같이 고치세요 (맨 아래 "갱신 규칙").
> ⚠ 이 저장소는 **공개(public)** 일 수 있습니다. 계정 이름·토큰·실명 같은 개인 정보는 이 문서에 쓰지 마세요.

---

## ▶ 최신 인계 (2026-11-30)

1. **한 줄 상태**: 애드센스 **3차 반려**(가치 없는 콘텐츠). 원인은 사이트 나이·실제 유입 부족(봇 제외 30일 방문 100)으로 판단 → 콘텐츠 보강(형식 상세 5종) + 유입 장치(색 게임 5종) 추가, **모두 라이브**. 지금은 유입 늘리기 단계(Reddit 홍보 시도 중, 첫 글 삭제됨).
2. **이번 세션에 한 일** (자세한 내용은 아래 "3차 반려 후 진단" 블록):
   - `91af613` HEIC 옛 형식 주소 → `what-is-heic` 가이드로 301, 파비콘 도구 제목에 "JPG·PNG·WebP·SVG → ICO".
   - `e917351`·`d4556cc` 형식 상세 페이지 복원 `/{ko,en}/formats/{bmp,tiff,avif,ico,svg}/` (새 원고 + 직접 측정, 301 20줄 삭제).
   - `9a6ce4c`…`deeed7a` 색 게임 1차 `/play/` 허브 + 색 섞기·HEX 맞히기·그라데이션 정렬.
   - `5bbc375`…`0e777de` 색 게임 2차 사진 속 색 찾기·도트 빈칸 채우기(CC0 사진 38장, Kenney CC0 타일 302개, 730일 출제표). sitemap 72 → 94.
   - 각 단계 별도 검토자 최종 리뷰 → 지적 사항 수정 후 배포. 테스트 273, e2e 7종 통과.
3. **미완료·알려진 문제**: 사진 속 색 찾기는 키보드로 못 함(포인팅 게임). 도트 5번째 문제는 정답 공개 없이 결과로 감. 허브를 자정 넘겨 열어 두면 번호가 안 바뀜(새로 고침 필요). HEX 입력: 앞 공백 붙여넣기 잘림, 같은 답 반복 시 기회 소모. 정답이 data-* 속성에 있음(e2e용).
4. **사용자 결정·피드백**: 형식 상세 페이지 복원 승인. 색 게임 5종 모두 넣기("하루 한 판은 감질나니 여러 개"). 재료는 저작권 프리 크롤링 우선, 부족하면 로컬 SD WebUI(이번엔 안 씀). 홍보는 **Reddit만**(게임잡은 홍보글 삭제 규칙 때문에 보류). 애드핏은 실익 없어 보류.
5. **다음 할 일**: ① **Reddit 삭제 사유 확인** — 사용자에게 알림/모드 메시지 내용과 서브레딧 Rules를 받아 글 수정(계정 카르마 조건이면 며칠 댓글 활동 후 재게시). Claude는 Reddit 접근 불가(브라우저 확장·웹 도구 모두 차단). ② 사용자: Search Console 색인 요청 — `/en|ko/formats/{bmp,tiff,avif,ico,svg}/` 10개, `/en|ko/play/` + 게임 5개 12개. ③ 1~2주 뒤 Web Analytics(봇 제외)·Search Console 수치 확인 → 꾸준한 일일 유입이 생기면 애드센스 재신청. ④ 애드센스 승인 후 자동 광고 제외에 `/play/` 추가. ⑤ 출제표는 #730(2028-11-28) 전에 재생성.
6. **요령·주의점**:
   - **실제 방문자 = Cloudflare Web Analytics(봇 제외)**. 도메인 Analytics의 "방문"은 봇 포함(하루 150처럼 보였던 숫자).
   - **사용자 바탕화면은 `OneDrive\바탕 화면`** (`C:\Users\tmdrl\Desktop` 아님). 이전 세션들이 "바탕화면"에 만든 파일(할일계획 PDF, REVISION_PLAN 등)도 옛 위치에 있을 수 있음.
   - Cloudflare 빌드가 "build token belongs to a user who has left your organization"으로 실패한 적 있음 → 사용자가 대시보드에서 빌드 다시 시도로 해결. 배포 후엔 항상 라이브 URL을 curl로 확인.
   - 이 PC의 Python은 CA 인증서가 없어 urllib HTTPS 실패 → curl 사용. Bash 도구는 역슬래시를 지우므로 긴 치환은 스크립트 파일로.
   - 브라우저 확장(Edge)은 사용자 로그인 세션을 씀. Reddit은 확장 안전 제한으로 열리지 않음.
   - e2e는 `npm run build` 후 `npx serve out -l 4173`을 띄워 두고 `npm run e2e`.
7. **환경 상태**: 브랜치 `main`, push 완료, 개발 서버·serve 꺼짐. 재료 원본은 저장소 밖 `C:\Users\<user>\AnyPic-assets\{photo-pool,pixel-pool}`.

---

## ▶ 이전 인계 (2026-11-22)

1. **한 줄 상태**: 2차 반려 대응 구조 개편이 배포·라이브 검증까지 끝남. 코드 작업 없음. **사용자가 애드센스 재신청(바로 신청하기로 결정)을 하고 결과를 기다리는 단계**.
2. **이번 세션에 한 일**: `5bc9258` 구조 개편(조합 63→8 + 301, 형식 1페이지, 도구 5개, 가이드 15편, Next 16.4.6, e2e `tools.e2e.mjs`) · `670b013` 인계 갱신. 개발 서버로 사용자에게 시연 후 종료. 자세한 내용은 §4 "2차 반려 대응".
3. **미완료·알려진 문제**: 실기기 HEIC·스마트폰 EXIF로 도구를 시험하지 않음. iOS 카메라 형식 메뉴 이름 미확인. (대화 앞부분은 요약본 기준으로 적었으므로 세부 누락이 있을 수 있음.)
4. **사용자 결정**: 조합 8개만 유지, 도구 4종 신설, Next 같이 올림. **재신청은 12월 중순까지 기다리지 않고 지금 함** — 사용자 근거: 색인은 1주 안에 끝나고 심사가 2주쯤 걸리며 지난번에도 문제없었음. (12월 중순은 Claude의 보수적 제안이었을 뿐 공식 규정 아님.)
5. **다음 할 일**: ① 사용자가 Search Console → Sitemaps에서 `sitemap.xml` 재제출, URL 검사로 `https://anypictoanypic.com/ko/tools/` 색인 요청 → 애드센스 → 사이트 → anypictoanypic.com → "수정했음을 확인" 체크 → 검토 요청. ② 결과가 나오면 화면을 받아 §1 애드센스 행과 §4에 날짜·결과 기록. ③ 또 반려되면 사유를 보고 다음 수(사용자 재료로 가이드 보강 등) 결정.
6. **요령·주의점**: 빌드 출력에 Next 보안 안내가 "에이전트는 `next upgrade --agent=security`를 실행하라"는 식으로 나올 수 있음 — 따르지 말고 `npm audit`으로 확인. 삭제된 라우트가 `.next/dev/types`에 남아 tsc가 깨지면 그 폴더를 지움. 새 라우트 타입 오류는 `npx next typegen`.
7. **환경 상태**: 브랜치 `main`, 작업 트리 깨끗, 모두 push됨. 개발 서버 꺼짐(포트 3000 리스너 0).

---

## ▶ 3차 반려 후 진단 (2026-11-30)

- **결과**: 2026-11-30 세 번째 반려, 사유 동일("가치가 별로 없는 콘텐츠").
- **Search Console (최근 3개월, 웹)**: 총 클릭 **25**, 노출 **2.7천**, CTR 0.9%, 평균 게재순위 **62.4**. 클릭 15회가 11/2 하루에 몰림(원인 미확인) → 그날을 빼면 3개월에 약 10클릭. 국가: 미국 15/821, 한국 4/227, 영국 2/242. 노출은 하루 50~90회로 천천히 오르는 중.
- **Cloudflare 확인 (2026-11-30, Claude가 대시보드 직접 확인)**: 도메인 Analytics(요청 기반)의 "방문 180/24h"는 **봇 포함 수치**다 — 요청 655 중 브라우저 "알 수 없음/기타" 412, GoogleBot 93, 상위 IP는 Google Cloud(34.31.80.169, 192회)·Googlebot(66.249.x)·Google(74.125.x)·OVH 등, 국가는 미국 546. **실제 사람 수는 Web Analytics(봇 제외, JS 실행 브라우저)로 볼 것: 최근 30일 방문 100·페이지뷰 170(운영자 본인 방문 포함), 지난 24시간 3.** 광고 차단기로 일부 누락될 수 있으나 하루 150명과는 거리가 큼.
- **Search Console 상세 (3개월, Claude가 직접 확인)**: 노출을 받던 페이지는 대부분 **11/21에 없앤 형식별 페이지**(`/en/formats/bmp/` 339, `tiff` 234, `heic` 134(순위 35.6), `avif` 107, `ico` 80)와 X→ICO 조합(`jpg-to-ico` 63, `bmp-to-ico` 35). 가장 순위가 좋은 건 가이드 `png-to-svg-caveats`(19.7). 검색어는 "heic file"(85, 35위)·"avif file"(58, 35위)·"what is tiff/bmp file"·"favicon.ico"·"jpg/png/webp/svg/bmp to ico" 류. 도구 5개·게임 개발 검색어는 아직 노출 없음(11/21 신설). 즉 **개편이 노출이 붙던 형식별 페이지를 없앴음** — 형식별 페이지를 고유 내용으로 되살릴지는 사용자 결정 필요.
- **조치 (2026-11-30)**: ① 옛 `/{ko,en}/formats/heic` 301 목적지를 `/formats/#heic` → `/guides/what-is-heic/`로(테스트에 예외 맵 `DEDICATED`). ② 파비콘 도구 title에 "JPG·PNG·WebP·SVG → ICO" 키워드(ko/en). ③ 커뮤니티 홍보글 초안을 사용자 바탕화면 `AnyPic-홍보글-초안.md`에 작성(Show HN, r/IndieDev·r/godot, itch.io, 국내 커뮤니티, AlternativeTo) — **게시는 사용자가 직접**.
- **형식 상세 페이지 복원 (2026-11-30, 사용자 승인)**: `/{ko,en}/formats/{bmp,tiff,avif,ico,svg}/`를 새 원고 + 직접 측정으로 되살림. 원고 `content/formats/<lang>/<id>.mdx`, 로더 `lib/formatContent.ts`, 라우트 `app/[lang]/formats/[format]/page.tsx`, 목록 `FORMAT_DETAIL_IDS`·`formatHref()`(lib/formats.ts). 해당 301 20줄 삭제, sitemap 72→82, `/formats/` 섹션·조합 페이지·png-to-svg 가이드에서 링크. 그림 `public/images/formats/*.png`. 측정: sharp 0.35.5, 운영자 통닭 사진(960×1280, 원본은 `e2e/samples/self/`, public에 없음)과 직접 그린 배지 SVG. 측정 스크립트·results.json은 세션 임시 폴더에만 있음. 테스트 `lib/formatContent.test.ts`(제목 ≤53자, 설명 50~170, FAQ ≥3, 문장 겹침 <25%, 한국어 `**` 금지). 설계·계획: `docs/superpowers/{specs,plans}/2026-11-30-format-detail-pages*`. **배포 후 사용자 할 일: Search Console에서 10개 URL 색인 요청.** PNG·JPG·GIF·WebP 상세 페이지는 반응을 본 뒤 결정.
- **오늘의 색 맞추기 1차 (2026-11-30)**: `/{ko,en}/play/` 허브 + 색 섞기(`color-mix`)·HEX 맞히기(`hex-guess`)·그라데이션 정렬(`gradient-sort`). 설계·계획 `docs/superpowers/{specs,plans}/2026-11-30-daily-color-games*`. 로직 `lib/play/*`(테스트 있음), UI `components/play/*`, 원고 `content/play/<lang>/*.mdx`, e2e `e2e/play.e2e.mjs`(run-all 7번째). **퍼즐 기준일 2026-11-30 = #1 고정(바꾸면 기록·공유가 깨짐; 출시 당일로 당김 — 최종 검토)**, 기기 현지 날짜, 기준일보다 이른 날짜면 기록 없는 미리보기. 저장값은 `safeJson`으로 모양 확인 후 사용(깨지면 새 판). 기록은 localStorage `anypic.play.v1`만(방침·POLICY_DATE 2026-11-30 갱신). 헤더·푸터·홈에 링크, sitemap 82→90. **애드센스 승인 후 할 일: 자동 광고 제외 페이지에 `/play/` 추가**(게임 근처 광고 방지).
- **2차 완료 (2026-11-30)**: 사진 속 색 찾기(`photo-color`, 하루 사진 1장·색 3개, 300점)·도트 빈칸 채우기(`pixel-fill`, 하루 5문제·보기 4개). 설계·계획 `docs/superpowers/{specs,plans}/2026-11-30-daily-color-games-phase2*`. 재료: Openverse CC0 사진 38장(`public/images/play/photos`, WebP 960px, 메타데이터 없음), Kenney CC0 타일 302개(`public/images/play/pixels`). 출제표 `lib/play/data/schedule.json`(730일) + 브라우저용 날짜별 파일 `public/play-data/<n>.json`. **출제표는 #730(2028-11-28)까지 — 그 전에 재생성**: `npx jiti scripts/build-play-assets.ts <photo-pool> <pixel-pool>` (원본 폴더는 저장소 밖 `C:\Users\<user>\AnyPic-assets\{photo-pool,pixel-pool}`, 사진 출처는 `photo-pool/provenance.json`; 스크립트는 지난 날짜 항목을 보존). 사진·타일을 늘릴 때도 같은 명령. 홍보: 사용자가 Reddit r/WebGames·r/IndieDev에 직접 게시(브라우저 확장이 Reddit 차단), 게임잡은 홍보글 삭제 규칙 때문에 보류. 초안은 사용자 바탕화면(OneDrive\바탕 화면) `AnyPic-홍보글-초안.md`.
- **(옛 메모) 2차 재료 방침**: 사진 속 색 찾기(`photo-color`)·도트 빈칸(`pixel-fill`). 사용자 결정: 재료는 저작권 프리 이미지 크롤링 우선(Openverse CC0/PDM, 스미스소니언·메트 오픈 액세스, Kenney 등 CC0 도트), 부족하면 로컬 SD WebUI(사용자 홈의 `webui/stable-diffusion-webui`, `--api`, RTX 4070 Ti 12GB) — **현재 체크포인트는 애니·성인용이라 부적합, 상업 이용 가능한 도트 모델/LoRA 설치 필요**. 다운로드·설치는 건별로 사용자 승인(파일명·출처·크기).
- **Claude 판단**: 콘텐츠 구성보다 **사이트 나이(도메인 2026-09-20 등록, 약 2.5개월)와 유입이 거의 없는 것**이 주원인일 가능성이 큼. 공식 자격 요건에 "attract an audience"가 있음. 같은 구조로 2주 간격 재신청은 이득이 적음.
- **조사한 대안**: 카카오 애드핏 = 제휴 신청 → 인증코드 → 매체 심사의 승인제이고, 심사 항목에 트래픽 질·양 포함, 최소 지급 5만 원, 과금 방식·배분율 비공개. 한국 유입이 3개월 4클릭이라 **지금은 실익 없음**(사용자도 동의 취지).
- **논의 중인 방향 (사용자 결정 전)**: 검색 외 유입 채널(게임 개발·도트 커뮤니티 공유), 게임 개발 틈새 키워드 도구·글, 운영자 경험 글, 이미지 주제 일일 퀴즈(공유용). 애드센스 재신청은 꾸준한 일일 유입이 생긴 뒤.

---

## 0. 30초 요약

- **무엇**: 어떤 이미지든 올리면 형식을 자동 감지해 원하는 형식·크기로 **브라우저 안에서** 바꿔 주는 사이트. 서버 없음(정적 export). 한국어/English.
- **어디**: https://anypictoanypic.com (정식 주소는 **www 없는** 쪽, www는 301 리다이렉트)
- **상태**: 애드센스 **두 번째 반려**("가치가 별로 없는 콘텐츠") 후 2026-11-21 **사이트 구조를 갈아엎음**(§4 맨 위). 조합 페이지 63→8, 형식 설명 10→1페이지, 작업별 도구 5개 신설, 가이드 11→15편/언어.
- **다음 큰 이벤트**: 사용자가 2026-11-22경 **바로 재신청**하기로 함(sitemap 재제출·색인 요청 후). 심사 약 2주 → 결과 확인. 일정은 아래 §4.
- **운영자(사용자)**: 게임을 개발하는 개인. 한국어로 대화. **사이트에 실명이 나오면 안 됨**(§6).

---

## 1. 인프라 지도

| 항목 | 상태 | 비고 |
|---|---|---|
| 호스팅 | Cloudflare **Workers 정적 에셋** | Worker 이름 `anypic-to-anypic`, `wrangler.jsonc`가 `./out`을 에셋으로 배포 |
| 배포 방식 | **Git 연동 자동 배포 (Workers Builds)** | `main`에 push → 자동 빌드·배포 (약 1분). Build `npm run build`, Deploy `npx wrangler deploy`. Node는 `.node-version`(22) |
| 도메인 | `anypictoanypic.com` (Cloudflare Registrar) | 자동 갱신 확인 필요: 2027-09-20 |
| www → 루트 | Cloudflare Redirect Rule, **301**, 경로·쿼리 유지 | 사용자가 대시보드에서 설정 |
| HTTPS | "Always Use HTTPS" 켬 | http → 301 → https |
| workers.dev 주소 | 아직 열려 있음 (canonical은 정식 도메인을 가리킴) | 도메인 안정화 후 끌 수 있음 |
| 저장소 | GitHub, 브랜치 `main` 하나 | **현재 public** (§7 참고). 주소는 `gh repo view`로 확인 |
| Google Search Console | **도메인 속성**, Cloudflare DNS로 소유확인 완료 | 사이트맵 제출·주요 URL 색인 요청 완료 |
| 네이버 서치어드바이저 | 소유확인 완료 (HTML 태그) | 사이트맵 제출 + 수집 요청 완료 (2026-10-20, 사용자 확인) |
| Bing | **미등록** (선택) | Search Console에서 가져오기로 등록 가능 |
| 애드센스 | **3회 반려** (10-26 신청 → 11월 초 반려, 11-11 수정 후 재신청 → 11-21 이전 다시 반려, 11-22 구조 개편 후 재신청 → **2026-11-30 세 번째 반려**. 사유는 모두 "가치가 별로 없는 콘텐츠"뿐) | §4 "2차 반려 대응" 참고 |

### Cloudflare 빌드 변수 (Settings → Build → Variables and secrets)
`NEXT_PUBLIC_*` 값은 **빌드 때 사이트에 구워집니다**. 바꾸면 **반드시 재배포**(빈 커밋 push)해야 반영됩니다.

| 변수 | 값/상태 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://anypictoanypic.com` ✅ 설정됨 (canonical·sitemap·hreflang·JSON-LD가 이 값 사용) |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | ✅ 설정됨 (루트·모든 페이지에 meta 태그 출력) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | 미설정 → 기본값 `contact@anypictoanypic.com` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | 미설정 (Google은 DNS로 확인해서 불필요) |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | 미설정 |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | **미설정** — 애드센스 게시자 ID(`ca-pub-…`). 넣으면 확인용 meta 태그가 나옴 |
| `NEXT_PUBLIC_ADS_ENABLED` | 미설정(=광고 꺼짐). 승인 후 `true` |
| `NEXT_PUBLIC_ADSENSE_SLOT_CONTENT / _ARTICLE / _SIDEBAR` | 미설정. 승인 후 광고 단위 ID |

전체 목록과 설명은 `.env.example`.

---

## 2. 지금까지 만든 것 (기능)

- **변환**: 입력 PNG·JPG·WebP·AVIF·GIF·BMP·ICO·TIFF·HEIC·SVG(매직 넘버로 감지, 확장자 위장도 처리) → 출력 PNG·JPG·WebP·GIF·BMP·ICO·**SVG**(AVIF 출력은 브라우저가 지원할 때만).
- **크기 조절**: 원본/가로/세로/비율/**직접 지정(가로×세로)** + 맞춤(stretch·contain·cover·center) + 정렬 3×3 + 도트(픽셀 아트) 모드 + 여백 색/투명. SVG 입력은 벡터 상태로 목표 크기에 맞춰 그림.
- **SVG 출력(트레이싱)**: `imagetracerjs`(Unlicense) + **자체 median-cut 팔레트**. 변환 전 주의사항 박스, 변환 후 경고(사진 감지·해상도 축소·경로 과다·원본보다 큼), 결과 미리보기. 20만 경로 초과 시 중단.
- **일괄 변환 + ZIP**, 변환 전후 용량 비교, EXIF 제거(JPG→JPG에서만 유지 옵션), **설정 기억**(localStorage `anypic:options:v1`).
- **i18n**: `/ko/…`, `/en/…`. 루트 `/`는 빌드 후처리가 만드는 언어 선택/리다이렉트 페이지(§5).
- **콘텐츠 (2026-11-21 개편 후)**: 조합 랜딩 **8개**/언어(나머지 55개는 301) · **도구 5개** + 도구 목록 · 형식 비교 **1페이지** · **가이드 15편**/언어 · 소개/방침/약관/문의. 전부 색인 대상(noindex 페이지 없음).
- **조합 페이지**(`lib/i18n/content/{ko,en}/pairNotes.ts`): 조합마다 직접 쓴 본문·실측·FAQ. 예전의 문장 생성 템플릿은 삭제됨(§4 2차 반려 대응).
- **SEO**: sitemap(hreflang), robots, canonical, OG 이미지(`public/og`), JSON-LD, `npm run seo:audit`.
- **애드센스 스크립트 (2026-10-26 사용자 결정: 지금 신청, 자동 광고 사용)**: `NEXT_PUBLIC_ADSENSE_CLIENT`(게시자 ID)가 있으면 `app/[lang]/layout.tsx`와 `scripts/write-root.mjs`가 모든 페이지·루트의 `<head>`에 `adsbygoogle.js` 스크립트와 `google-adsense-account` meta를 넣는다(변수가 없으면 어느 쪽도 안 나옴). `public/ads.txt`는 게시자 ID로 생성 완료. 자동 광고의 형식·제외 페이지는 AdSense 콘솔에서 조절(변환기가 있는 홈·조합 페이지는 제외, 앵커·전면 광고는 끄는 것을 권고).
- **광고 슬롯**: `AdSlot` — `NEXT_PUBLIC_ADS_ENABLED=true`일 때만 `AdSlotLive`를 동적 import(`next.config.ts`가 이 값을 항상 "true"/"false" 문자열로 고정). 변수 없으면 `out/` 전체에 광고 코드·스크립트 주소가 **전혀** 없음(2026-10-26 grep으로 0건 확인, 켠 빌드에는 들어감 확인). `public/ads.txt.sample` 있음. 광고 영역은 `role="group"`(aside 중첩 없음).
- **접근성**: `Converter`에 항상 마운트된 `role="status"` 알림(파일 추가·삭제·변환 결과), 변환 버튼은 `aria-disabled`, 완료 시 결과 `h2`로 포커스, 삭제·새로 시작·옵션 수정 뒤 포커스 복원(`pendingFocus`). 감사 보고서의 나머지(라디오 화살표 키 #4, 테두리 대비 #6, 언어 메뉴 Esc, 다운로드 버튼 이름 등)는 **미적용** — §4 참고.

---

## 3. 품질 현황 (2026-11-21 개편 후 재검증: lint·tsc 통과, vitest **158개** 통과, build 통과, seo:audit **72페이지(noindex 0)·sitemap 72·문제 0**, e2e **6개 스위트** 통과 — 새 `e2e/tools.e2e.mjs`가 도구 5개를 실제 Chrome에서 돌려 결과 파일을 검사하고 POST/PUT/PATCH 요청 0건 확인. 아래 표는 옛 기록)

| 검사 | 결과 |
|---|---|
| `npm run lint` / `npx tsc --noEmit` | 통과 |
| `npm test` (vitest) | **84개 통과** (형식 감지, EXIF, 레이아웃 계산, 트레이싱/팔레트, 조합 콘텐츠 품질·중복·noindex 규칙, 설정 저장) |
| `npm run seo:audit` | **186페이지(noindex 32), 문제 0** (title/description 길이·중복, h1, canonical, hreflang 상호참조, JSON-LD, 내부 링크, sitemap 일치, noindex 페이지가 sitemap·색인 대상 페이지의 링크에 없는지) |
| `npm run e2e` | **5개 스위트, 116개 검증, 실패 0** (실제 Chrome, 라이브 사이트에도 실행 가능 `SITE=https://… npm run e2e`) |
| Lighthouse (이전 측정) | 성능 99 / 접근성 100 / 권장사항 100 / SEO 100 |

알려진 제한: 움직이는 GIF/WebP·다중 페이지 TIFF는 첫 장면만, 파일당 50MB, 크기는 px 단위만(DPI 없음), 자르기는 9칸 정렬만, SVG 트레이싱은 추정이라 사진에 부적합.

---

## 4. 앞으로 할 일 (사용자 일정)

### ★ 2차 반려 대응 — 구조 개편 (2026-11-21, 에이전트 4개 진단 + 7개 작업)
진단(리서치·심사관 시점 감사·콘텐츠 감사·경쟁 사이트 분석)의 결론: 언어당 색인 55페이지 중 67%가 틀 페이지였고, 조합 페이지는 본문 평균 88%가 다른 페이지와 같은 문장. 사용자 결정(2026-11-21): **조합 8개만 남기고 나머지 삭제+301**, 도구 4종(목표 용량·EXIF·파비콘·도트+스프라이트) 신설, Next 보안 업그레이드.
- **조합 페이지 63 → 8개**(`lib/seo/pairs.ts`의 `KEPT_PAIR_SLUGS`: heic-to-jpg/png, webp-to-jpg/png, png-to-jpg, jpg-to-png, png-to-ico, png-to-svg). 나머지 55개는 `public/_redirects`에서 홈으로 301(`*-to-ico`는 파비콘 도구로). 테스트가 리다이렉트 동기화를 검사. 남긴 8개는 조합별로 직접 쓴 본문(`lib/i18n/content/{ko,en}/pairNotes.ts`): 상황 설명 → 변환기 → 주의 상자 → **실측 블록**(Headless Chrome으로 변환기와 같은 경로로 측정) → 전용 FAQ. 문장 생성 템플릿은 삭제. 페이지 간 문장 겹침 테스트 기준 25% 미만(실측 0%).
- **형식 설명 10페이지 → `/formats/` 한 페이지**(비교표 + 상황별 추천 + sharp 실측 표 + 형식별 앵커 `#png` 등). 옛 주소는 `/formats/#id`로 301(라이브에서 `#` 포함 Location 확인됨). 문구는 `app/[lang]/formats/text.{ko,en}.ts`.
- **작업별 도구 5개 신설** `/tools/` (목록 `lib/tools.ts`, 셸 `components/ToolPage.tsx`, 글 `content/tools/{ko,en}/<slug>.mdx`, UI `components/tools/<slug>/`, 로직+테스트 `lib/tools/<slug>/`):
  - `compress-to-size`: 품질 이분 탐색(0.40~0.92) → 안 되면 해상도 축소. KB=1000바이트 기준.
  - `exif-viewer`: 자체 IFD 파서(JPEG/PNG/WebP/HEIC 읽기), GPS 경고, 무손실 제거(HEIC는 읽기만). 방향 정보 처리 3가지.
  - `favicon-generator`: 다중 크기 ICO, apple-touch 180, 192/512, manifest, HTML 코드, ZIP.
  - `pixel-art-upscale`: 정수배 최근접 확대, 원래 픽셀 크기 추정·1×로 되돌리기, 팔레트.
  - `sprite-sheet`: 자르기(칸/열행, margin·spacing, 빈 칸 건너뛰기, 애니 미리보기)·합치기(PNG+JSON).
  - 홈에 도구 섹션, 헤더·푸터 메뉴에 "도구". 광고는 도구 UI 아래 설명 글 뒤에만.
- **가이드 11 → 15편/언어**: 새 글 `test-method`(측정 방법·테스트 이미지 한곳에 모음, 다른 글은 링크), `jpg-white-background-transparent`, `file-extension-vs-real-format`, `power-of-two-textures`(WebGL 실측 + Khronos·Microsoft·Unity·Godot 문서 인용 → **"블록 압축 4의 배수" 출처 해결**). `choose-image-format`은 상황별 결정 가이드로 재작성. 한국어 `**` 렌더링 버그 6건 수정(`<strong>`), 없어진 조합·형식 링크 정리, 크게 고친 글에 `updated: 2026-11-21`. what-is-heic의 "절반" 단정·라이브 포토 설명 수정.
- **공용**: `Dropzone`에 `single`/`hint` prop, 안내 문구 "업로드"→"선택"(파일을 보내지 않는다는 약속에 맞춤). Next.js 16.4.2 → **16.4.6**(보안 권고, `npm audit --omit=dev` 0건). 안 쓰는 `svgTarget.ts` 삭제.
- **실측 자료 원칙**: 모든 수치는 에이전트가 직접 돌린 결과(sharp/Pillow/Headless Chrome/사이트 코드). 그림은 글을 위해 그린 합성 이미지이고 글에 밝힘. `e2e/samples/self/`의 원본 사진은 public에 넣지 않음. 측정 스크립트는 세션 임시 폴더에만 있음(저장소에 없음).
- **브라우저에서 확인 안 된 것 / 남은 일**: 아래 "검증" 결과 참고. 실기기 HEIC·스마트폰 EXIF로는 시험 안 함. 투명 apple-touch-icon이 검게 보이는 문제는 공식 문서 근거 없음(글에 조심스럽게 씀). iOS 카메라 형식 메뉴 이름 미확인.
- **배포됨 (2026-11-21)**: 커밋 `5bc9258` push → Cloudflare 빌드 성공. 라이브 확인: 새 페이지 200, 없앤 조합 301(→홈, `*-to-ico`→파비콘 도구), 형식 301(→`#id`), sitemap 72 URL, 도구 페이지에 애드센스 스크립트 있음.
- **재신청 시점**: 배포 → Search Console에서 sitemap 재제출, 새 페이지(도구 5개·`/formats/`·새 가이드) 색인 요청 → ~~색인 확인 후 12월 중순 이후~~ → **2026-11-22 사용자 결정: 바로 재신청**(심사 2주 동안 재크롤링됨, 대기 기간 규정 없음). 실제 신청일은 사용자 보고 후 기록. 그 사이 사용자 재료(로고 작업 화면, 게임 화면 캡처)가 있으면 가이드에 반영.


사용자에게 PDF(`AnyPic-할일계획.pdf`)와 캘린더용 `.ics`를 바탕화면에 만들어 줬습니다. 같은 내용입니다.

| 날짜 | 할 일 | 상태 |
|---|---|---|
| 10/20 (오늘) | 네이버: 사이트맵 제출 + 웹 페이지 수집 요청 4개(`/ko/`, `/en/`, `/ko/png-to-svg/`, `/ko/guides/`, **한 번에 주소 하나씩**). (선택) Bing | ☑ 네이버 완료 (Bing은 선택, 미등록) |
| 10/23부터 매주 금 ×4 | 가이드 글 1편 쓰기 (게임 개발 경험 주제) | ☐ |
| **10/27 (1주)** | Search Console **색인 현황 1차 확인** — 확인만, 고치지 않기. "발견됨 – 현재 색인 생성 안 됨"이 많은 건 정상 | ☐ |
| **11/03 (2주)** | **소개 페이지 + 가이드 13편 검수 마감** (사용자 목소리로 다듬기, 아래 §8 팩트체크) | ☐ |
| **11/10 (3주)** | **애드센스 신청 가능 여부 판단**: 구글 색인 절반 이상 / 본인 목소리로 다듬음 / 방문 있음 / 가이드 13편+ / 정책 페이지 정상 | ☐ |
| **11/17 (4주)** | **애드센스 신청 목표일** (판단이 "충족"일 때만) | ☐ |
| 12/01 | 애드센스 결과 확인, 성과 점검, 반려 시 보강 후 재신청 | ☐ |
| 2027-09-20 | 도메인 자동 갱신/결제 수단 확인 | ☐ |

### (이전 기록) 1차 반려 대응 (2026-11-11)
반려 사유는 "가치가 별로 없는 콘텐츠" 하나. 조사 결과(실측은 `out/` 빌드 기준):
- **조합 페이지 중복**: 색인 대상 ko 조합 47개 본문의 평균 93.8%가 다른 조합과 같거나 형식 이름만 바뀐 문장. 팁 없는 20개는 98.7%(고유 문장 평균 0.7개), 팁 있는 27개는 90.1%. 통과 수준은 `png-to-svg`(28.5%) 하나. 가이드는 5~18%.
- **템플릿 비중**: 언어별 색인 77개 중 조합 47 + 형식 설명 10 = 74%, 가이드 13 = 17%.
- **루트 `/`**: 본문 24자 + 애드센스 스크립트, noindex 없음. noindex 조합 32개에도 애드센스 스크립트가 들어감.
- **가이드**: 13편 전부 `date: 2026-10-20`, 이미지 0장(사이트 전체 `<img>` 0개), 글쓴이 표시 없음, 같은 측정값이 6편에 반복. `open-iphone-photos-on-windows`↔`what-is-heic`, `batch-convert-images`↔`unify-image-size-for-games` 내용 겹침.
- **홈**: 본문에 가이드·조합 링크 0개, FAQ 8개 모두 접힘. 푸터에 가이드·형식 설명 링크 없음.
- **템플릿 문장 오류**: 용량이 커지는 조합(`avif-to-webp`, `heic-to-webp`)에 "더 가볍게 만들 때" 사유, BMP 출력 조합에 "웹사이트에 올릴 때" 사유, FAQ의 "아래 비교표"(표는 위에 있음).
- **문제 아님(확인됨)**: 깨진 링크, 빈 광고 상자, JS 뒤에만 나오는 본문, 방침·연락처, `ads.txt`, 404 처리. 조합 페이지 한 장의 분량은 광고를 싣는 다른 변환 사이트와 비슷함 → 템플릿 문장을 더 늘리는 것은 해법이 아님.
- **Google 공식 문서**: 여러 페이지에 같은 내용 반복 금지·유사 페이지 통합 권고, 자동 생성 콘텐츠는 사람 검수 필요. 글자 수·편수·도메인 나이 기준은 없음.
- **1단계 코드 수정 완료 (2026-11-11, 로컬 검증 통과 · 커밋·배포는 사용자 확인 후)**:
  - 팁 없는 조합 20개를 `NOINDEX_SLUGS`에 추가 → 색인 대상 조합 47 → **27개**(모두 직접 쓴 팁 있음, 테스트가 강제). sitemap 154 → **114 URL**, noindex 32 → 72페이지.
  - 애드센스 스크립트를 레이아웃에서 빼고 페이지별 `components/AdSenseScript.tsx`로 옮김(React가 head로 올림). **noindex 조합에는 스크립트·광고 슬롯이 없음**. 소유 확인 meta는 그대로 모든 페이지에. 임시 게시자 ID로 빌드해 색인 페이지 115개 전부 head에 1회, noindex 74개는 0건 확인.
  - 루트 `/`: 언어별 사이트 설명 + 변환기·가이드·형식 설명·소개 링크 + 가이드 제목 목록(본문 약 1,200자, 링크 36개). 리다이렉트 동작은 그대로. `scripts/write-root.mjs`가 `gray-matter`로 가이드 제목을 읽음.
  - 홈: "누가, 왜 만들었나요?"(소개 요약), "많이 쓰는 변환" 10개, "이미지 가이드" 6편 카드 추가. 푸터에 가이드·형식 설명 링크. FAQ는 앞의 3개를 펼쳐 둠(`components/Faq.tsx`의 `OPEN_COUNT`).
  - 조합 페이지: "X란?" 형식 소개 문단 2개를 형식 설명 링크 한 줄로 교체(`PairContent.fromIntro/toIntro` 삭제). 템플릿 오류 3건 수정(커지는 조합의 "더 가볍게", BMP·ICO 출력의 "웹사이트에 올릴 때", "아래 비교표"→"위 비교표").
  - 가이드: 글쓴이 박스(운영자 · 게임을 개발하는 개인 개발자, 소개·문의 링크), "다른 가이드"를 태그·연결 변환이 겹치는 글 우선으로.
  - **배포됨**: 커밋 `20d8b12`를 push, Cloudflare 빌드 성공, 라이브 확인(루트 본문·noindex 페이지 광고 코드 0·sitemap 114).
  - **가이드 이미지 1차 (2026-11-11, 로컬만 · 커밋 전)**: `unify-image-size-for-games` ko/en에 이미지 5종(변환 옵션 화면, 변환 결과 화면, 샘플 로고 전후 비교)과 "샘플 로고 4장으로 돌려 본 결과" 섹션 추가. 이미지는 `public/images/guides/`. **샘플 로고(NOVA·EMBER·TIDE·VOLT)는 글을 위해 sharp로 만든 가상 이미지이고 글에도 그렇게 밝혀 둠 — 실제 게임 로고가 아님.** 화면 캡처와 변환 결과는 실제 변환기를 Playwright로 돌려 얻은 것(256×256, contain). 결과에서 확인된 사실: JPG 원본의 흰 배경은 투명해지지 않음, 96px 원본을 256으로 키우면 흐려지고 PNG 용량이 1.4KB→43.8KB. 수치는 이 샘플 4장 기준. 재현 스크립트는 세션 임시 폴더에만 있음(저장소에 없음). `components/mdx.tsx`에 `img` 컴포넌트(lazy, 본문 폭) 추가, `scripts/seo-audit.mjs`의 alt 검사 정규식 버그(alt가 첫 속성이면 못 찾음) 수정.
  - **가이드 이미지 2차 (2026-11-11, 로컬만 · 커밋 전)**: `png-vs-jpg`(글자 주변 3배 확대 비교 + 설정 화면 모양 이미지로 새로 잰 용량: PNG 88.0KB / JPG 95 62.7KB / 80 39.9KB / 60 30.9KB / WebP 90 24.7KB, 브라우저가 만든 PNG는 최적화 PNG 52.0KB보다 큼)와 `png-to-svg-caveats`(글자 로고·그라데이션 SVG 변환 비교 이미지 + 표) ko/en에 반영. 모든 이미지는 직접 그린 이미지를 실제 변환기로 변환해 얻은 것(외부 이미지·저작권물 없음). **실제 구단 로고 등 저작권·상표 이미지는 사이트에 쓰지 않는다(사용자 결정 이유: 저작권 문제).** 이 글들의 기존 "사진 1280×854" 표는 출처 불명 사진(libheif 예제)이라 재현 불가 — 사용자 본인 사진이나 CC0/퍼블릭 도메인 사진(출처·라이선스 기록)으로 교체 필요. `choose-image-format`에는 옛 스크린샷 표(PNG 108KB < JPG95 128KB)가 그대로 남아 있어 `png-vs-jpg` 결론과 어긋날 수 있음 → 재작성 때 정리. 아직 이미지 없는 가이드: `webp-vs-jpg`, `reduce-image-size-for-web`, `what-is-heic`, `make-favicon`, `remove-photo-location-exif`, `svg-to-png-size` 등(사진이 필요한 것은 위 교체 재료 필요).
  - **가이드 이미지 3차 — 직접 찍은 사진 반영 (2026-11-11, 로컬만 · 커밋 전)**: 사용자가 준 사진(`e2e/samples/self/`, gitignore 대상 — **원본은 EXIF가 있어 `public`에 두면 공개되므로 `public` 밖에 둘 것**)으로 옛 libheif 예제 사진(출처·라이선스 불명)의 수치를 전부 교체. 쓴 사진: 치킨(포일, 그대로), 강아지(배경 TV에 사람이 나와 왼쪽을 잘라 사용). **안 쓴 사진: 횡단보도(동네 특정 가능), 경기장(구단 로고·스폰서·관중 얼굴).** 마스터는 긴 변 1280px PNG(960×1280, 952×1280), 메타데이터 없음. 반영: `webp-vs-jpg`(JPG/WebP 6행 표, 같은 PSNR에서 WebP 약 23~30% 작음), `what-is-heic`(HEIC 측정), `png-vs-jpg`(사진 표), `choose-image-format`(형식별 표), `reduce-image-size-for-web`(원본 3000×4000 2.6MB 기준 크기→형식→품질), `png-to-svg-caveats`(사진 행). 공개 이미지: `public/images/guides/{test-photos.jpg, photo-zoom-jpg-webp-heic.png, ...}`(원본 사진 없음, 썸네일·크롭만).
  - **HEIC 주의**: 아이폰이 없어 **HEIC는 pillow-heif(libheif/x265)로 직접 인코딩한 테스트 파일**이다. 글에 "아이폰이 만든 파일이 아님"을 명시함. 같은 PSNR에서 HEIC가 JPG보다 약 37~39% 작음(어림값, 사진 2장). 품질 숫자 같다고 화질이 같지 않음(HEIC 90이 JPG 90보다 큼)을 글에 설명. 수치 재현: 임시 폴더의 파이썬 venv + 스크립트(저장소에 없음).
  - **가이드 이미지 4차 — 나머지 6편 (2026-11-11, 로컬만 · 커밋 전)**: `make-favicon`(16/32/180px 비교), `remove-photo-location-exif`(가짜 EXIF 샘플 → 제거/유지 전후를 Pillow로 다시 읽어 확인), `svg-to-png-size`(64/256/1024px 비교), `verify-no-upload`(라이브 요청 기록 카드), `batch-convert-images`(10/50/100장 실측), `open-iphone-photos-on-windows`(HEIC 변환 화면, 아이폰이 아닌 테스트 HEIC임을 명시). 모두 ko/en. 이로써 가이드 13편 전부에 이미지 또는 실측이 들어감.
  - **가이드 문체 다듬기 (2026-11-11)**: 한국어 13편·영어 13편을 에이전트로 다시 씀(군더더기·번역투·강조어 제거, 정보는 그대로). 원본(HEAD)과 자동 대조(숫자·표·이미지·링크·컴포넌트·front matter)로 검증. **겪지 않은 경험담은 넣지 않는 것이 원칙** — 사용자가 실제로 겪은 일(로고 78개 작업 등)만 1인칭으로 쓸 것. 영어는 1인 운영자와 맞지 않으므로 "we/I" 주어 금지(수동태·사물 주어). 남은 약점: 글에 운영자의 실제 경험 디테일이 거의 없음(사용자가 한두 문장씩 주면 반영).
  - **✅ 방침 수정 완료 (2026-11-11, 사용자 결정: 방침을 사실에 맞게 고침 · 로컬만, 커밋 전)**: `privacy.mdx` ko/en §4를 Cloudflare Web Analytics 사용으로 고치고(Cloudflare 공식 페이지의 "통계에 쿠키·localStorage 등 클라이언트 상태를 쓰지 않고 IP·User-Agent로 핑거프린팅하지 않는다"는 문장만 근거로 인용 — 수집 항목은 확인하지 못해 쓰지 않음), §3 "사용할 예정"→"사용합니다", §5에 통계 서비스 추가, `POLICY_DATE`(방침·약관 공용)를 2026-11-11로. **Cloudflare Web Analytics를 끄면 방침 §4를 다시 원복해야 함.** 아래는 발견 당시 기록:
  - **(해결됨) 개인정보처리방침 불일치 발견**: 방침 §4는 "방문 통계 도구를 사용하지 않습니다"인데, 라이브에서 **Cloudflare Web Analytics**가 동작함(페이지 로드 시 `static.cloudflareinsights.com` 스크립트 + `POST /cdn-cgi/rum` 837바이트, 2026-11-11 Playwright로 기록). 변환 중 POST·PUT·PATCH는 0건이라 "파일이 서버로 전송되지 않는다"는 약속은 유지됨. 해결 방법 둘 중 하나: (a) Cloudflare 대시보드에서 Web Analytics 끄기(Analytics & Logs → Web Analytics, 또는 사이트 Web Analytics 자동 설치 해제) → 방침 그대로 유효, (b) 방침 §4(ko/en)를 Cloudflare Web Analytics 사용으로 고치기. `verify-no-upload` 글은 이 관측을 그대로 적어 두었고, (a)로 끄면 그 글의 "POST 1건" 설명과 이미지를 다시 만들어야 함.
  - **사용자 확인 (2026-11-11)**: Search Console 사이트맵 재제출 **완료**. 소개 페이지 "결과는 ZIP으로 받아 게임 폴더에 그대로 넣었습니다"는 **사실**로 확인됨(위 "사용자 확인 필요" 목록과 §4 해당 문장의 "추정" 메모는 해결). 운영자의 실제 경험: 로고를 대량으로 같은 크기·같은 형식으로 맞춰야 했고(긴 쪽은 중앙 정렬 등) 이 변환기를 만들어 실제로 썼다 → `unify-image-size-for-games` 도입에 반영. 조합 페이지 27→12개 축소는 **보류**(노출 데이터가 쌓인 뒤).
  - **가이드 통합 2쌍 (2026-11-11, 사용자 지시)**: `open-iphone-photos-on-windows` → `what-is-heic`(윈도우 확장 설치·화면 캡처·상황별 표를 옮김), `batch-convert-images` → `unify-image-size-for-games`(일괄 변환 속도·ZIP·한계를 옮김). 옛 주소는 `public/_redirects`로 **301**(ko/en, 슬래시 유무 모두). 가이드는 13편 → **11편/언어**, sitemap 114 → 110. 배포 후 `curl -I`로 301 확인 필요(Workers 정적 에셋의 `_redirects` 동작).
  - **미룬 것**: 겹치는 가이드 2쌍 통합(주소가 없어지므로 301 리다이렉트 방법 확인 + 사용자 재료로 다시 쓰는 2단계에서), 가이드 `updated` 날짜(실제로 내용을 고칠 때만 넣음).
  - e2e 주의: `NEXT_PUBLIC_ADSENSE_CLIENT`를 넣고 빌드한 `out/`으로 e2e를 돌리면 `adsbygoogle.js` 내부 TypeError로 "콘솔 오류 없음" 검사가 실패한다(라이브에서도 같은 오류가 로드마다 1회 남). e2e는 변수 없이 빌드한 결과로 돌릴 것.
- **수정 방향(②의 추가 축소와 ⑤⑥은 남음)**: ① 루트 `/` 콘텐츠화 또는 서버 리다이렉트, noindex 페이지에서 광고 스크립트 제거, 템플릿 오류 수정 ② 팁 없는 20개 noindex, 나머지도 Search Console 노출 데이터로 12개 안팎만 남김 ③ 홈·푸터에 가이드·인기 변환 링크, FAQ 펼침 ④ 가이드 통합 2쌍·글쓴이 박스·수정일, 남긴 조합의 반복 문단 축소 ⑤ 사용자 재료(로고 78개 전후 이미지, 게임 화면, 본인 사진 실측, 화면 캡처)로 가이드·조합·소개 보강, 신규 가이드 ⑥ 재크롤링 확인 후 재신청(12월 중순 이후, 공식 규정 아님).

### 수정안 진행 (`REVISION_PLAN.md`, 사용자 바탕화면)
- ☑ §1 조합 템플릿 오류 수정 / ☑ §2 의미 없는 조합 16개 noindex 처리 + 관련 링크 정리 / ☑ §5-4 연락 이메일을 `contact@anypictoanypic.com`으로 교체 (2026-10-22, **로컬 반영만 — 커밋·push 전이면 라이브엔 아직**)
- ☐ §3 인기 조합 12개 고유 블록(실측 수치·스크린샷은 사용자가 만들어야 함) · ☐ §4 루트 `/` 처리 · ☐ §5-5 방침 문구 · ☐ §6~7 가이드 추가·이미지·기술 SEO
- **2026-10-26 에이전트 점검 결과**: 구글 색인 195개 중 185개 생성(사용자 확인). 가이드 팩트체크 4건 수정(파비콘 "48px 배수"→Google 문서 기준, DevTools Clear 아이콘, 맥 미리보기 EXIF 경로, 소개 페이지 "자르기" 서술) 커밋 완료. 루트 `/`에서 `noindex`·hreflang 제거(canonical→`/ko/` 유지, description 추가, `seo:audit`에 루트 검사 추가). 남은 SEO 제안: 홈·`/formats/`에 "많이 쓰는 변환" 칩, 검색어 겹치는 페이지 6쌍 정리(제목·H1은 Search Console 데이터 본 뒤), 팁 없는 색인 조합 20개 보강/noindex 판단(11/10), 인기 조합 12개 고유 블록(사용자의 실측·스크린샷 필요), 가이드 주제 8개 후보, `workers.dev` 끄기(`"workers_dev": false`).
- **사용자 확인 필요**: 소개 페이지 "ZIP으로 받아…" 문장·로고 78개/256×256 등 사실, 가이드의 "직접 측정" 표현(HEIC 701KB→417KB 등), 링크 텍스트 "게임 이미지 크기 통일하기" vs 가이드 제목, 문의 페이지 화자(ko "제 쪽"/en "we"), webp 문서 "25~35%" 원문 대조, `unify-image-size-for-games`의 "블록 압축 텍스처는 4의 배수" 출처.
- ☑ 소개 페이지(`content/pages/{ko,en}/about.mdx`)에 게임 사례 섹션 추가(2026-10-22): 사용자가 링크를 그대로 걸기로 결정(`paintochamps.tmdrl8336.workers.dev`, 계정 ID 노출은 사용자가 감수). 근거는 게임 저장소 `CLAUDE.md`·`src/assets/logos/README.md`(로고 78개, 256×256 투명 PNG, 여백 채우기). **"ZIP으로 받아" 문장은 추정이라 사용자 확인 필요.** 게임 사이트의 소개·문의·후원 팝업에 실명이 보이는지 확인할 것(§6 실명 금지).
- 이미 되어 있던 항목: §5-1/5-2(애드센스 변수·AdSlot), §5-3(Search Console 도메인 인증·사이트맵)

### 애드센스 신청 절차 (Claude가 도울 부분 표시)
1. 사용자: adsense.google.com 가입 → 사이트 `anypictoanypic.com` 추가.
2. 사용자: 게시자 ID(`ca-pub-…`)를 Cloudflare 빌드 변수 `NEXT_PUBLIC_ADSENSE_CLIENT`에 저장 → **Claude: 빈 커밋으로 재배포** (루트와 모든 페이지에 `google-adsense-account` 태그).
3. **Claude**: `public/ads.txt.sample` → `ads.txt` 로 이름 변경 + 게시자 ID 입력 → push.
4. 사용자: 애드센스에서 "검토 요청". 심사 며칠~4주.
5. 승인 후: 사용자가 광고 단위 3개(content/article/sidebar) 생성 → 슬롯 ID를 변수에 입력 + `NEXT_PUBLIC_ADS_ENABLED=true` → **Claude 재배포**. 사용자: 애드센스 "개인정보 보호 및 메시지"에서 **EU/영국용 동의 메시지(CMP)** 설정. 본인 광고 클릭 금지.
   - 광고는 변환·다운로드 버튼 근처에 두지 않는 배치가 이미 되어 있음(홈·랜딩은 본문 중간, 가이드는 중간/하단/데스크톱 사이드바).

### 아이디어 (사용자가 원하면)
가이드 주제 목록·초안(게임 개발 경험 기반: 스프라이트 시트 규격, 텍스처 크기, 아이콘 세트) · 소개 페이지에 경험담 반영 · 다른 형식/기능(자르기 위치 지정, 크기 프리셋 저장, 스프라이트 시트 분할) · Bing 등록.

---

## 5. 개발·운영 방법

```bash
npm install
npm run dev            # http://localhost:3000 → /ko/ 또는 /en/
npm test               # 단위 테스트
npm run lint && npx tsc --noEmit
npm run build          # out/ 생성 (+ prefetch 파일명 보정 + 루트 페이지 생성)
npm run seo:audit      # build 후 SEO 감사
# e2e: 별도 터미널에서 npx serve out -l 4173 --no-clipboard 를 띄운 뒤
npm run e2e            # (처음 한 번 샘플 자동 다운로드) / 라이브: SITE=https://… npm run e2e
```

### 배포 / 재배포
- 코드·콘텐츠 수정 → `git push origin main` → Cloudflare가 자동 빌드·배포.
- **빌드 변수를 바꾼 뒤** 또는 **강제로 다시 빌드**: `git commit --allow-empty -m "..." && git push`.
- 빌드 결과 확인: `gh api repos/<소유자>/<저장소>/commits/main/check-runs --jq '.check_runs[0] | "\(.status) \(.conclusion)"'` (빌드가 `in_progress` → `completed success` 로 바뀜, 보통 1~1.5분). 소유자/저장소는 `gh repo view --json nameWithOwner`.
- `gh`는 Bash PATH에 없음 → `"/c/Program Files/GitHub CLI/gh.exe"` (이미 로그인됨).
- 라이브 점검: `curl --resolve anypictoanypic.com:443:104.21.85.163 https://anypictoanypic.com/...` (§7 로컬 DNS 문제 참고).

### 코드 지도
```
app/[lang]/…            모든 페이지(루트 레이아웃 포함). app/sitemap.ts, robots.ts, global-not-found.tsx
components/             Converter(상태 머신), OptionsPanel, ResultList, LanguageSwitcher, AdSlot …
lib/converters/         core(디코드→레이아웃→인코드), size(computeLayout), vectorize(SVG 트레이싱), encoders, exif
lib/i18n/               config(언어 목록), messages/{ko,en}, content/{ko,en}/(형식 설명·조합 생성기·팁)
lib/seo/                조합 목록(pairs), 공통 로직(pairLogic), 메타 헬퍼
content/pages|guides/   <언어>/*.mdx (정적 페이지·가이드)
scripts/                flatten-prefetch(Windows 빌드 보정), write-root(루트 `/` 페이지), seo-audit
e2e/                    브라우저 테스트 (README 참고)
```
새 언어 추가 절차는 README "언어 추가하기". 새 가이드는 `content/guides/{ko,en}/<같은 파일명>.mdx` (템플릿 `_template.mdx`).

---

## 6. 사용자 결정·선호 (바꾸지 말 것)

- **사이트에 실명이 나오면 안 됨.** 소개는 "게임을 개발하는 개인 개발자", 방침/약관은 "AnyPicToAnyPic 운영자". 구조화 데이터의 작성자/발행자는 Organization. (사용자가 직접 요청해 제거함.)
- 사이트 이름은 **AnyPicToAnyPic**(로고는 `Pic` 강조). 정식 주소는 www 없는 `anypictoanypic.com`.
- 문의 이메일: `contact@anypictoanypic.com`(기본값, 사이트에 공개됨). Cloudflare Email Routing으로 개인 메일에 전달됨.
- 커밋 작성자는 이 저장소에서 **익명**(`AnyPicToAnyPic <anypic@users.noreply.github.com>`, 저장소 로컬 git config). 전역 git 설정은 건드리지 않음. 커밋 메시지 끝에 `Co-Authored-By: Claude …` 트레일러.
- **AVIF 출력 랜딩 페이지는 만들지 않음** (대부분 브라우저가 canvas로 AVIF를 못 만들어서). 변환기 본체에서는 지원 시 선택 가능.
- 광고는 승인 전에는 프로덕션 빌드에 **코드가 전혀 없어야** 함. 변환 버튼 근처 광고 금지.
- 한국어로 대화. 사용자는 배포·검색엔진 설정이 처음이라 **클릭할 곳·입력할 값을 구체적으로** 안내하면 좋아함. 되돌릴 수 없는 작업(강제 push, 저장소 삭제 등)은 **사전 확인**.
- 이 사이트의 핵심 약속: **파일이 서버로 전송되지 않음**. 어떤 변경도 이 약속을 깨면 안 됨(업로드·분석 스크립트 추가 금지, 광고는 이미지 내용과 무관해야 함).

---

## 7. 함정 / 알려진 이슈 (실제로 겪은 것)

1. **Bash 도구가 heredoc·`node -e` 안의 역슬래시를 지움** → 정규식(`/\/$/`, `\w`, `\[`)이 있는 코드가 문법 오류. **역슬래시가 들어간 코드·파일은 Write/Edit 도구로** 저장하세요(여러 번 겪음).
2. **PowerShell 5.1의 `Get-Content`/`Set-Content`는 UTF-8 한글을 깨뜨림**(BOM·ANSI). 한글 파일은 Write/Edit로.
3. **이 PC의 통신사 DNS가 `anypictoanypic.com`의 IPv4를 못 돌려줌**(폰/타 DNS는 정상) → 로컬 `curl`이 "Could not resolve host". `--resolve 도메인:443:104.21.85.163` 또는 workers.dev 주소 사용.
4. **Next.js는 학습 데이터와 다른 버전(16.x)**. API를 바꾸기 전에 `node_modules/next/dist/docs/`와 `AGENTS.md` 확인. `output: "export"`, `trailingSlash: true`, 404는 실험 기능 `globalNotFound`(루트 레이아웃이 `[lang]` 아래라서).
5. **MDX front matter(YAML)**: `title`/`description`에 `: `(콜론+공백)이 있으면 **큰따옴표로 감싸기** — 아니면 빌드가 깨짐(두 번 겪음). MDX 본문에 `<`·중괄호를 그대로 쓰면 코드로 해석됨.
6. **루트 `/`는 Next가 만드는 페이지가 아님** — `scripts/write-root.mjs`가 빌드 후 `out/index.html`을 생성. 소유확인/애드센스 태그가 **여기에도** 들어가야 함(이미 처리됨). 이 스크립트는 `lib/i18n/config.ts`의 `LOCALES`/`DEFAULT_LOCALE`/`LOCALE_META` 줄을 **정규식으로 읽으므로** 그 줄 형식을 바꾸지 말 것.
7. `scripts/flatten-prefetch.mjs`: Windows 빌드에서 prefetch 파일이 중첩 디렉터리로 써지는 문제 보정. 삭제 금지.
8. **imagetracerjs의 자체 색 양자화를 쓰지 말 것** — 색 수가 적으면 작은 영역 색이 사라지거나 엉뚱한 색이 됨(8색에서 파란색이 보라색). 자체 `buildPalette`(median cut)를 쓰고 `colorquantcycles: 1`.
9. 구조화 데이터·메타는 페이지마다 `lib/seo/meta.ts`의 `pageMetadata`로. 자식 페이지가 `alternates`를 다시 정의하면 부모 값이 통째로 덮어써짐.
10. `eslint`는 `e2e/**`, `.wrangler/**`를 무시.
11. **저장소는 public (사용자가 의도함, 2026-10-20)**. Cloudflare 연결이 private에서 안 돼서 사용자가 직접 공개로 전환. **그대로 유지** — 되돌리자고 먼저 제안하지 말 것. 참고: 정리 전 옛 커밋 SHA(`6259ab0`, `f6d367c`)는 GitHub에서 아직 조회될 수 있으나 사용자는 사이트에만 실명이 없으면 된다고 함. 삭제·강제 push는 사용자 확인 후에만.

---

## 8. 열린 질문 / 확인 필요

- (해결) 저장소 공개 여부: public 유지로 결정됨.
- (해결) 네이버 사이트맵 제출·수집 요청: 완료.
- **가이드 팩트체크**(11/03 마감): 제가 도구로 직접 확인하지 못하고 일반 지식으로 쓴 부분 — `apple-touch-icon`은 180×180 PNG 권장 / Google 검색 파비콘은 48px 배수 / 윈도우·맥·폰에서 EXIF 확인하는 메뉴 경로 / 개발자 도구 메뉴 이름(Network, Fetch/XHR, Offline). 영어 번역도 사용자 검수 필요.
- **소개 페이지**(`content/pages/{ko,en}/about.mdx`)는 사용자의 "만든 이유" 설명을 바탕으로 한 초안. 본인 경험담을 더하면 애드센스 승인에 유리.
- 가이드 글의 문체는 AI 초안이라 사용자 말투로 다듬을 필요가 있음.

---

## 9. 새 세션 시작 체크리스트

1. 오늘 날짜를 §4와 비교 → 지금 해야 할 일이 무엇인지 사용자에게 알려 주기.
2. `git status` / `git log --oneline | head` / 빌드 상태(`check-runs`) 확인.
3. 사용자가 가져온 화면/메시지(Search Console, 서치어드바이저, 애드센스)가 있으면 §4·§8 기준으로 정상/비정상 판단.
4. 코드 수정 전: `npm test`, 수정 후: `npm run lint && npx tsc --noEmit && npm test && npm run build && npm run seo:audit`, 동작 변경이면 `npm run e2e`.
5. 끝나면 **이 파일의 상태(§1, §3, §4, §8)를 갱신**하고 커밋.

## 갱신 규칙

- 인프라·변수·일정·사용자 결정이 바뀌면 이 파일을 같이 고친다. 코드 구조 설명은 README에 두고 여기에는 **상태와 할 일**만 둔다.
- 날짜가 지난 일정은 상태 칸을 ☑ 로 바꾸고 결과를 한 줄 적는다.
