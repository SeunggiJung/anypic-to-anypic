# 형식별 설명 페이지 복원 — 설계 (2026-11-30, 사용자 승인)

## 왜
Search Console 3개월 데이터에서 노출이 붙던 페이지는 11/21 개편 때 `/formats/#id`로 301 처리한 형식별 페이지였다
(`/en/formats/bmp/` 339, `tiff` 234, `avif` 107, `ico` 80 노출. 검색어는 "what is bmp file", "tiff file", "avif file", "favicon.ico", "svg file format" 류).
개편의 이유는 틀 문장 반복이었으므로, 이번에는 형식마다 새로 쓴 본문과 직접 잰 수치로 다시 만든다.

## 목표 / 비목표 / 실패 조건
- 목표: BMP, TIFF, AVIF, ICO, SVG 5개 형식의 독립 페이지(ko/en)를 예전 주소 `/{lang}/formats/<id>/`에 되살린다.
- 비목표: PNG·JPG·GIF·WebP 페이지(반응을 본 뒤 결정), HEIC(전용 가이드 `what-is-heic`로 301 유지), `/formats/` 비교 페이지 재작성.
- 실패 조건: 페이지끼리, 또는 `/formats/` 섹션과 문장이 많이 겹침 / 출처 없는 수치 / "파일이 서버로 가지 않는다" 약속에 어긋나는 내용 / 운영자 실명.

## 접근 (고른 것: A)
- **A. MDX 원고 + 공용 셸 (고름)**: `content/formats/{ko,en}/<id>.mdx`(front matter: title, h1, description, lead, updated) + `app/[lang]/formats/[format]/page.tsx`가 도구 페이지 셸과 같은 구조(경로 → H1·요약 → 핵심 사실 표 → 본문 MDX → 광고 → 다른 형식)로 렌더링. 가이드·도구와 같은 방식이라 글 쓰기·검수가 쉽다.
- B. 옛 `[format]/page.tsx`(git `5bc9258^`) 복원 + TS 텍스트: 틀 FAQ 생성기가 다시 들어와 반복 문장 문제가 재발할 위험.
- C. `/formats/` 섹션만 길게 늘리기: 노출을 받던 URL이 돌아오지 않는다.

## 설계
- **라우트**: `FORMAT_DETAIL_IDS = ["bmp","tiff","avif","ico","svg"]` (lib/formats.ts). `generateStaticParams`는 이 5개 × 언어. `dynamicParams = false`.
- **리다이렉트**: `public/_redirects`에서 이 5개의 `/formats/<id>` 301 규칙(ko/en, 슬래시 유무 = 20줄) 삭제. 나머지 형식은 그대로 `/formats/#id`. `formatsRedirects.test.ts`가 "상세 페이지가 있는 형식은 리다이렉트가 없어야 한다"를 검사.
- **허브 연결**: `/formats/` 비교표와 해당 형식 섹션에 "자세히" 링크. 상세 페이지는 `/formats/`와 관련 도구·가이드·조합으로 링크.
- **sitemap**: `/formats/<id>/` 5개 추가(priority 0.6, lastModified = updated).
- **페이지 구성** (형식마다 다른 질문에 답한다):
  - 첫 문단: 검색한 사람의 질문("BMP 파일이 뭔가요?")에 바로 답.
  - 핵심 사실 표: 확장자, MIME, 압축, 투명, 애니메이션, 브라우저 표시, 이 사이트에서 읽기/쓰기 (lib/formats.ts 데이터).
  - 형식 고유 실측 (아래), 그림 1장 이상.
  - 어디서 열리나 / 언제 쓰고 언제 피하나 / 흔한 문제.
  - FAQ 3~4개(본문 `## 자주 묻는 질문` 아래 `###`), 관련 도구·가이드·변환 링크.
- **형식별 실측 주제** (sharp/Pillow로 세션 임시 폴더에서 측정, 저장소의 기존 테스트 이미지 사용: `public/images/guides/test-photos.jpg`, 측정용 배지):
  - BMP: 해상도별(800×600 ~ 4000×3000) 24비트 BMP 용량 = 공식 계산과 실측, 같은 사진의 PNG·JPG와 비교. 비트 깊이(1·8·24·32)와 행 패딩.
  - TIFF: 같은 사진을 무압축·LZW·ZIP·JPEG·(예측기 유무)로 저장한 용량, 여러 페이지 TIFF.
  - AVIF: 인코딩 effort(속도)별 시간·용량, 품질별 용량·PSNR, 색 서브샘플링(4:2:0 vs 4:4:4)이 빨간 글자에 주는 영향.
  - ICO: 16·32·48·64·128·256px을 BMP로 담을 때와 PNG로 담을 때 크기, 크기 조합별 총 용량.
  - SVG: 같은 배지 SVG 원본·최소화·gzip 크기, 렌더링 해상도별 PNG 크기, PNG→SVG 추적 결과의 색 수별 파일 크기.
  - 측정 방법은 `test-method` 가이드에 맞추고, 수치는 원고 안에 쓰며 재현 스크립트는 저장소 밖(세션 임시 폴더).
- **중복 검사**: 테스트로 5개 상세 페이지 본문끼리, 그리고 `/formats/` 섹션 본문과의 문장 겹침이 25% 미만인지 확인(pairContent.test.ts의 문장 비교 방식 재사용).
- **광고**: 본문 뒤 `AdSlot` 하나 + `AdSenseScript` (도구·가이드와 동일 규칙).

## 빌더에게 맡기는 것
- 셸 컴포넌트를 ToolPage와 공유할지 별도로 둘지, 사실 표 문구의 i18n 위치.
- 그림 구성(형식마다 1~2장, 합성 이미지임을 글에 밝힘).

## 검증
`npm run lint && npx tsc --noEmit && npm test && npm run build && npm run seo:audit`, 배포 후 `/en/formats/bmp/` 200·리다이렉트 없음 확인, Search Console에서 5개 URL 색인 요청(사용자).
