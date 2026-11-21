/**
 * site.webmanifest 내용과 head에 붙일 HTML 코드를 만든다 (순수 함수).
 */

/** ZIP에 들어가는 PNG 아이콘들 */
export const PNG_OUTPUTS = [
  { name: "apple-touch-icon.png", size: 180 },
  { name: "icon-192.png", size: 192 },
  { name: "icon-512.png", size: 512 },
] as const;

/** favicon.ico 기본 크기 */
export const DEFAULT_ICO_SIZES = [16, 32, 48] as const;
/** 고를 수 있는 ICO 크기 */
export const ICO_SIZE_CHOICES = [16, 24, 32, 48, 64, 128, 256] as const;

export interface ManifestInput {
  /** 사이트·앱 이름 (비우면 name/short_name을 넣지 않는다) */
  name?: string;
  /** #rrggbb */
  themeColor: string;
  /** #rrggbb — 앱을 열 때 잠깐 보이는 배경 */
  backgroundColor: string;
  /** 파일을 둔 경로 접두사. 기본 "/" (사이트 최상위) */
  basePath?: string;
}

export function normalizeBase(base = "/"): string {
  let b = base.trim() || "/";
  if (!b.startsWith("/") && !/^https?:\/\//.test(b)) b = `/${b}`;
  if (!b.endsWith("/")) b += "/";
  return b;
}

const HEX = /^#[0-9a-f]{6}$/i;
function color(c: string, fallback: string): string {
  return HEX.test(c) ? c.toLowerCase() : fallback;
}

export function buildManifest(input: ManifestInput): string {
  const base = normalizeBase(input.basePath);
  const name = input.name?.trim();
  const manifest: Record<string, unknown> = {};
  if (name) {
    manifest.name = name;
    manifest.short_name = name.length > 12 ? name.slice(0, 12) : name;
  }
  manifest.icons = [
    { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png" },
    { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png" },
  ];
  manifest.theme_color = color(input.themeColor, "#ffffff");
  manifest.background_color = color(input.backgroundColor, "#ffffff");
  manifest.display = "standalone";
  return JSON.stringify(manifest, null, 2) + "\n";
}

export interface SnippetInput {
  hasSvg: boolean;
  themeColor: string;
  basePath?: string;
}

export function buildHtmlSnippet(input: SnippetInput): string {
  const base = normalizeBase(input.basePath);
  const lines = [
    input.hasSvg
      ? `<link rel="icon" href="${base}favicon.ico" sizes="32x32">`
      : `<link rel="icon" href="${base}favicon.ico" sizes="any">`,
  ];
  if (input.hasSvg) lines.push(`<link rel="icon" href="${base}icon.svg" type="image/svg+xml">`);
  lines.push(`<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">`);
  lines.push(`<link rel="manifest" href="${base}site.webmanifest">`);
  lines.push(`<meta name="theme-color" content="${color(input.themeColor, "#ffffff")}">`);
  return lines.join("\n") + "\n";
}
