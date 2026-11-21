import type { FormatsPageText } from "@/lib/formatText";

/**
 * /ko/formats/ 통합 비교 페이지 본문.
 * 수치는 app/[lang]/formats/measurements.ts(이 페이지용 실측)와 가이드의 실측(HEIC, WebP)에서 온 것만 쓴다.
 */
export const FORMATS_PAGE: FormatsPageText = {
  intro: [
    "이 사이트가 다루는 이미지 형식 10가지를 한 페이지에 모았습니다. 먼저 표에서 차이를 훑고, 용도별 추천에서 답을 찾은 뒤, 더 알고 싶은 형식의 항목으로 내려가면 됩니다.",
    "형식 설명에 흔히 나오는 \"몇 % 더 작다\"는 숫자는 어떤 이미지를 어떤 설정으로 저장했는지에 따라 크게 달라집니다. 그래서 사진 한 장과 그래픽 한 장을 모든 형식으로 저장해 크기를 직접 재고, 그 결과를 아래에 그대로 실었습니다.",
  ],
  rows: {
    png: { compression: "무손실", transparency: "○ (반투명 포함)", animation: "– (APNG는 별도)", use: "로고, 스크린샷, 글자가 있는 이미지", browser: "모두" },
    jpg: { compression: "손실", transparency: "–", animation: "–", use: "사진, 어디서나 열려야 하는 파일", browser: "모두" },
    webp: { compression: "손실 · 무손실", transparency: "○", animation: "○", use: "웹사이트에 올리는 사진과 그래픽", browser: "모두" },
    avif: { compression: "손실 · 무손실", transparency: "○", animation: "○", use: "용량을 최대한 줄여야 하는 웹 이미지", browser: "최신 브라우저 모두" },
    gif: { compression: "무손실 (256색 제한)", transparency: "△ (투명/불투명 두 단계)", animation: "○", use: "짧은 움직이는 그림, 색이 적은 작은 그래픽", browser: "모두" },
    bmp: { compression: "보통 압축 없음", transparency: "–", animation: "–", use: "BMP만 받는 오래된 프로그램·장비", browser: "모두" },
    ico: { compression: "PNG나 BMP를 담는 그릇", transparency: "○", animation: "–", use: "파비콘, 윈도우 아이콘", browser: "모두" },
    tiff: { compression: "무압축 · LZW · JPEG 등 여러 가지", transparency: "○", animation: "– (여러 페이지 가능)", use: "스캔, 인쇄, 사진 보관", browser: "Safari만" },
    heic: { compression: "손실", transparency: "○", animation: "–", use: "아이폰 사진 저장", browser: "Safari만 (17 이상)" },
    svg: { compression: "벡터 (도형을 적은 텍스트)", transparency: "○", animation: "○", use: "로고, 아이콘, 단순한 일러스트", browser: "모두" },
  },
  tableNote:
    "브라우저 칸은 웹페이지에서 <img>로 바로 보이는지를 2026년 11월 기준 최신 Chrome·Edge·Firefox·Safari로 적은 것입니다. 변환기 칸은 이 사이트에서 그 형식을 읽을 수 있는지(입력)와 그 형식으로 저장할 수 있는지(출력)입니다.",
  choices: [
    {
      need: "사진을 보내거나 아무 곳에나 올릴 때",
      pick: "JPG",
      why: "받는 쪽이 어떤 기기·프로그램을 쓰든 열립니다. 품질 80~90이면 대부분 충분합니다.",
      link: { href: "/guides/webp-vs-jpg/", label: "WebP vs JPG" },
    },
    {
      need: "내가 관리하는 웹사이트에 올리는 사진",
      pick: "WebP (가능하면 AVIF)",
      why: "아래 측정에서 같은 화질 기준으로 WebP는 JPG보다 약 20%, AVIF는 약 36% 작았습니다.",
      link: { href: "/guides/reduce-image-size-for-web/", label: "웹용 이미지 용량 줄이기" },
    },
    {
      need: "로고, 스크린샷, 글자가 많은 이미지",
      pick: "PNG 또는 WebP 무손실",
      why: "글자 가장자리가 번지지 않습니다. 측정한 그래픽에서 WebP 무손실은 PNG보다 31% 작았습니다.",
      link: { href: "/guides/png-vs-jpg/", label: "PNG vs JPG" },
    },
    {
      need: "투명 배경이 필요할 때",
      pick: "PNG 또는 WebP",
      why: "JPG와 BMP는 투명이 없고, GIF는 반투명 그림자와 부드러운 가장자리가 사라집니다.",
    },
    {
      need: "파비콘, 프로그램 아이콘",
      pick: "ICO (+ PNG)",
      why: "ICO 한 파일에 16·32·48px을 함께 넣으면 크기마다 따로 다듬은 이미지가 쓰입니다.",
      link: { href: "/tools/favicon-generator/", label: "파비콘 생성기" },
    },
    {
      need: "크기를 마음대로 키워야 하는 로고",
      pick: "SVG",
      why: "원본이 벡터일 때만 의미가 있습니다. PNG를 SVG로 바꾸면 도형으로 다시 그린 근사치가 됩니다.",
      link: { href: "/guides/png-to-svg-caveats/", label: "PNG를 SVG로 바꿀 때 알아 둘 점" },
    },
    {
      need: "아이폰 사진(HEIC)을 윈도우나 웹에서 쓸 때",
      pick: "JPG로 변환",
      why: "HEIC는 Safari와 애플 기기 밖에서는 대부분 바로 열리지 않습니다.",
      link: { href: "/heic-to-jpg/", label: "HEIC → JPG 변환" },
    },
    {
      need: "업로드 용량 제한(예: 1MB 이하)을 맞춰야 할 때",
      pick: "JPG 또는 WebP",
      why: "품질만 깎기보다 픽셀 크기를 먼저 줄이는 편이 화질을 덜 잃습니다.",
      link: { href: "/tools/compress-to-size/", label: "용량 맞춰 줄이기" },
    },
    {
      need: "도트(픽셀 아트) 그림을 크게 키울 때",
      pick: "PNG",
      why: "손실이 없어 도트 경계가 그대로 남습니다. 보간 없이 정수 배율로 키워야 흐려지지 않습니다.",
      link: { href: "/tools/pixel-art-upscale/", label: "픽셀 아트 확대" },
    },
  ],
  measure: {
    intro: [
      "아래 숫자는 이 페이지를 위해 2026년 11월에 잰 값입니다. 테스트 이미지는 두 장입니다. 하나는 가이드에서 쓴 직접 찍은 사진 두 장(치킨, 강아지)을 이어 붙인 축소본을 600×394로 줄인 사진이고, 다른 하나는 측정용으로 그린 512×512 배지 그래픽(투명 배경, 반투명 그림자, 글자)입니다.",
      "저장은 이 사이트의 변환기가 아니라 Node.js 이미지 라이브러리 sharp(0.35.5, libvips 8.18.7)의 기본 설정으로 했습니다. 브라우저마다 인코더가 달라 변환기 결과와 바이트 수까지 같지는 않지만, 형식 사이의 순서와 대략적인 비율을 보기에는 충분합니다. sharp가 저장하지 못하는 BMP와 ICO는 픽셀과 PNG 데이터를 규격대로 직접 묶어 만들었고, HEIC는 이 도구로 만들 수 없어 측정에서 뺐습니다(HEIC 항목에 가이드의 측정값이 있습니다).",
    ],
    imagesAlt:
      "측정에 쓴 이미지 두 장. 왼쪽은 치킨과 강아지 사진을 이어 붙인 사진, 오른쪽은 파란 원 안에 노란 별과 LV 3 글자가 있는 배지 그래픽",
    photoTitle: "사진",
    photoNote:
      "형식 옆 숫자는 품질 설정입니다. PSNR은 원본 픽셀과 얼마나 가까운지를 나타내며 높을수록 원본에 가깝습니다. 품질 숫자가 같다고 화질이 같지는 않아서, JPG 80과 WebP 80은 PSNR이 거의 같지만(36.8dB, 36.7dB) AVIF 50은 34.0dB로 원본에서 조금 더 멀어졌습니다. 원본이 한 번 JPG로 저장된 작은 이미지라는 점도 감안해 주세요. 카메라에서 바로 나온 큰 사진이라면 모든 숫자가 훨씬 커집니다.",
    equalTitle: "같은 화질(PSNR)에서 비교한 사진 크기",
    equalNote:
      "JPG·WebP·AVIF를 품질 20부터 98까지 2씩 바꿔 저장한 뒤, 원본과의 가까움이 같아지는 지점의 크기를 이웃한 두 측정값 사이 직선으로 어림했습니다. 세 지점 모두 WebP는 JPG보다 약 20~21%, AVIF는 약 36% 작았습니다. 직접 찍은 사진 두 장으로 잰 WebP vs JPG 가이드에서는 WebP가 23~30% 작았으니, 사진에 따라 이 정도 폭은 달라진다고 보면 됩니다.",
    graphicTitle: "그래픽",
    graphicNote:
      "투명을 지원하지 않는 JPG는 흰 배경으로 채워 저장했습니다. 그래픽에서는 순서가 사진과 크게 다릅니다. 도형을 글자로 적은 SVG가 665바이트로 가장 작고, WebP 무손실은 PNG보다 31% 작았습니다. GIF는 12.6KB로 작아 보이지만, 원본에 있던 반투명 픽셀 30,655개가 하나도 남지 않았습니다.",
    figureAlt:
      "같은 배지의 오른쪽 아래 가장자리를 3배 확대해 어두운 배경에 올린 비교. PNG는 부드러운 그림자가 남아 있고, GIF는 그림자가 사라졌으며, JPG는 투명했던 부분이 흰색으로 채워져 있다",
    figureCaption:
      "어두운 배경에 올리면 차이가 바로 보입니다. GIF는 픽셀마다 완전히 투명하거나 완전히 불투명한 두 가지만 가능해 그림자가 통째로 사라지고, JPG는 투명 자체가 없어 흰 사각형이 남습니다.",
    notes: {
      gif256: "256색으로 줄어듦",
      bmpRaw: "압축 없음",
      svgSource: "도형을 적은 텍스트",
      icoSmall: "16·32·48px 세 장",
      icoBig: "256px 한 장이 28.2KB",
      lossy: "손실 압축",
      gifAlpha: "반투명 픽셀 모두 사라짐",
      pngPalette: "색을 256개로 줄인 PNG",
      jpgWhite: "투명 부분을 흰색으로 채움",
    },
  },
  sections: {
    png: {
      body: [
        "PNG는 손실이 없지만, 크기는 저장하는 프로그램과 설정에 따라 꽤 달라집니다. 측정한 배지 그래픽은 기본 설정에서 35.4KB, 압축 수준을 최대로 올리면 33.5KB, 색을 256개로 줄인 PNG는 18.3KB였습니다.",
        "사진에는 맞지 않습니다. 600×394 사진이 PNG로 598.9KB, JPG 90으로 72.3KB였으니 8배가 넘습니다. 편집 중간 파일처럼 화질을 한 번도 잃으면 안 될 때만 사진을 PNG로 두세요.",
        "움직이는 PNG(APNG)는 브라우저에서 재생되지만, 이 변환기는 첫 장면만 정지 이미지로 저장합니다. 도트 그래픽을 키울 때도 PNG가 기본인데, 보간 없이 정수 배율로 키워야 경계가 흐려지지 않습니다.",
      ],
      links: [
        { href: "/guides/png-vs-jpg/", label: "PNG vs JPG" },
        { href: "/tools/pixel-art-upscale/", label: "픽셀 아트 확대" },
        { href: "/guides/unify-image-size-for-games/", label: "게임 이미지 크기 통일하기" },
      ],
    },
    jpg: {
      body: [
        "JPG에는 투명이 없어서 투명한 PNG를 JPG로 바꾸면 투명했던 곳이 한 가지 색으로 채워집니다. 이 변환기는 그 색을 직접 고를 수 있고 기본은 흰색입니다.",
        "품질 숫자는 인코더마다 의미가 달라, 다른 프로그램의 \"품질 80\"과 화질이 같다는 보장이 없습니다. 저장할 때마다 손실이 다시 일어나므로 편집은 원본으로 하고, JPG 저장은 마지막에 한 번만 하는 편이 좋습니다.",
        "휴대폰으로 찍은 JPG에는 촬영 위치(GPS)가 들어 있는 경우가 많습니다. 이 변환기는 기본으로 EXIF를 지우고, JPG를 JPG로 바꿀 때만 EXIF 유지를 고를 수 있습니다.",
      ],
      links: [
        { href: "/tools/exif-viewer/", label: "EXIF 보기" },
        { href: "/guides/remove-photo-location-exif/", label: "사진 위치 정보 지우기" },
        { href: "/tools/compress-to-size/", label: "용량 맞춰 줄이기" },
      ],
    },
    webp: {
      body: [
        "WebP의 손실 모드와 무손실 모드는 사실상 서로 다른 압축 방식입니다. 사진은 손실, 로고와 스크린샷은 무손실이 맞습니다. 측정한 그래픽에서 무손실 WebP는 24.3KB로 PNG(35.4KB)보다 31% 작았습니다.",
        "손실 WebP는 색 정보를 가로세로 절반 해상도로 저장합니다. 빨간 글자나 가는 색 선이 번질 수 있으니, 글자가 중요한 이미지는 무손실로 저장하세요.",
        "브라우저에서는 문제없지만 오래된 편집 프로그램과 일부 업로드 폼은 .webp를 받지 않습니다. 움직이는 WebP도 있지만, 이 변환기는 첫 장면만 저장합니다.",
      ],
      links: [
        { href: "/guides/webp-vs-jpg/", label: "WebP vs JPG" },
        { href: "/guides/reduce-image-size-for-web/", label: "웹용 이미지 용량 줄이기" },
      ],
    },
    avif: {
      body: [
        "이번 측정에서 사진과 그래픽 모두 가장 작게 나온 형식입니다. 같은 PSNR에서 JPG보다 약 36% 작았습니다. 대신 저장(인코딩)에 시간이 더 걸립니다.",
        "보는 것은 최신 Chrome, Edge, Firefox, Safari 모두 되지만, 브라우저 안에서 AVIF로 저장하는 기능은 아직 일부 브라우저에만 있습니다. 이 변환기는 지금 쓰는 브라우저가 AVIF를 만들 수 있을 때만 출력 선택지에 보여 줍니다.",
        "오래된 프로그램과 일부 업로드 폼에서는 열리지 않을 수 있어, 남에게 보내는 파일보다 직접 관리하는 웹사이트에 맞습니다.",
      ],
      links: [{ href: "/guides/reduce-image-size-for-web/", label: "웹용 이미지 용량 줄이기" }],
    },
    gif: {
      body: [
        "GIF는 한 장면에 256색까지만 씁니다. 사진을 GIF로 저장하면 181.6KB로 JPG 90(72.3KB)의 2.5배였고, 줄어든 색을 점으로 섞어 표현해 표면이 거칠어집니다.",
        "투명도 켜고 끄기 두 단계뿐이라 반투명 그림자와 부드러운 가장자리가 사라집니다(위 확대 이미지).",
        "이 변환기는 움직이는 GIF를 읽을 때 첫 장면만 쓰고, GIF로 저장할 때도 정지 이미지 한 장을 만듭니다. 색이 적은 작은 그래픽은 작게 저장되고 오래된 프로그램에서도 열린다는 점은 여전히 장점입니다.",
      ],
      links: [{ href: "/guides/choose-image-format/", label: "이미지 형식 고르는 법" }],
    },
    bmp: {
      body: [
        "BMP는 보통 압축하지 않아서, 크기가 내용과 상관없이 가로 × 세로 × 픽셀당 바이트로 정해집니다. 600×394 사진을 24비트로 저장하면 600 × 394 × 3 = 709,200바이트에 헤더 54바이트를 더한 692.6KB가 됩니다.",
        "이 변환기가 만드는 BMP는 24비트라 투명이 없고, 투명한 부분은 고른 배경색으로 채워집니다.",
        "BMP만 받는 오래된 프로그램이나 장비가 아니라면 쓸 이유가 거의 없습니다. 손실 없이 보관하려면 PNG가 훨씬 작습니다(그래픽 기준 1.0MB 대 35.4KB).",
      ],
      links: [],
    },
    ico: {
      body: [
        "ICO는 이미지 형식이라기보다 여러 크기의 그림을 한 파일에 담는 그릇입니다. 윈도우 비스타 이후로는 각 크기를 PNG로 압축해 넣을 수 있습니다.",
        "배지 그래픽으로 16·32·48px을 담은 ICO는 6.2KB였고, 256px을 하나 더 넣자 34.4KB가 됐습니다. 256px 한 장이 28.2KB를 차지하므로, 웹 파비콘용이라면 작은 크기만 넣어도 충분합니다.",
        "이 변환기의 ICO 출력은 256×256 이하 정사각형 한 장을 담고, 가로세로 비율이 다르면 가운데에 맞춥니다. 여러 크기를 한 파일에 넣으려면 파비콘 생성기를 쓰세요.",
      ],
      links: [
        { href: "/tools/favicon-generator/", label: "파비콘 생성기" },
        { href: "/guides/make-favicon/", label: "파비콘 만들기" },
      ],
    },
    tiff: {
      body: [
        "TIFF는 무압축, LZW, ZIP, JPEG 같은 여러 압축 방식과 여러 페이지를 담을 수 있는 틀입니다. 그래서 어떤 TIFF가 열리는지는 안에 쓴 압축 방식에 따라 달라집니다.",
        "측정한 사진은 LZW 압축 TIFF가 466.1KB로 PNG(598.9KB)보다 작았지만, 그래픽에서는 TIFF가 54.8KB로 PNG(35.4KB)보다 컸습니다. 무손실끼리도 이미지에 따라 순서가 바뀝니다.",
        "브라우저 중에는 Safari만 TIFF를 바로 보여 줍니다. 이 변환기는 TIFF를 직접 풀어서 읽지만 여러 페이지 중 첫 페이지만 변환하고, TIFF로 저장하는 기능은 없습니다.",
      ],
      links: [],
    },
    heic: {
      body: [
        "아이폰은 설정 > 카메라 > 포맷이 '높은 효율성'이면 HEIC로, '호환성 우선'이면 JPG로 찍습니다. 설정 > 사진 > 'Mac 또는 PC로 전송'을 '자동'으로 두면 컴퓨터로 옮길 때 JPG로 바뀌어 넘어오기도 합니다.",
        "sharp로는 HEIC를 만들 수 없어 이 페이지에서는 재지 않았습니다. HEIC 가이드에서 직접 찍은 사진 두 장으로 같은 PSNR에서 비교했을 때 HEIC는 JPG보다 약 37~39% 작았습니다(아이폰이 아니라 libheif로 만든 테스트 파일).",
        "Safari(17 이상)를 빼면 브라우저가 HEIC를 보여 주지 못하고, 윈도우는 확장 프로그램이 있어야 열립니다. 이 변환기는 HEIC를 브라우저 안의 디코더로 풀기 때문에 다른 형식보다 시간이 더 걸리고, HEIC로 저장하는 기능은 없습니다.",
      ],
      links: [{ href: "/guides/what-is-heic/", label: "HEIC 파일이란?" }],
    },
    svg: {
      body: [
        "SVG는 픽셀이 아니라 도형을 적은 텍스트 파일입니다. 측정용 배지의 SVG 원본은 665바이트로 같은 모양의 512px PNG(35.4KB)의 2% 정도이고, 몇 배로 키워도 깨지지 않습니다.",
        "사진처럼 색이 연속으로 변하는 이미지는 도형으로 옮길 수 없습니다. 이 변환기의 PNG → SVG는 색을 몇 개로 줄이고 윤곽을 따라 그리는 방식이라 단순한 로고와 아이콘에만 맞습니다.",
        "SVG를 PNG로 바꿀 때는 정해진 픽셀 크기가 없어서 몇 픽셀로 그릴지 직접 정해야 합니다. 또 SVG 안에는 스크립트를 넣을 수 있어, 보안상 SVG 업로드를 막는 서비스가 많습니다.",
      ],
      links: [
        { href: "/guides/png-to-svg-caveats/", label: "PNG를 SVG로 바꿀 때 알아 둘 점" },
        { href: "/guides/svg-to-png-size/", label: "SVG를 PNG로 바꿀 때 해상도 정하기" },
      ],
    },
  },
};
