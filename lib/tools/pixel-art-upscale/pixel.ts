/**
 * 픽셀 아트 정수배 확대·축소, 원래 픽셀 크기 추정, 팔레트 집계.
 * 브라우저 API에 의존하지 않는 순수 함수 (ImageData와 같은 모양의 객체를 받는다).
 */

export interface RGBAImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** 결과 한 변의 최대 길이. 이보다 크면 브라우저 캔버스가 실패하거나 메모리가 부족해지기 쉽다. */
export const MAX_OUTPUT_SIDE = 16384;
/** 결과 전체 픽셀 수 상한 (8192×8192 = 약 6,700만 픽셀 ≈ RGBA 256MB) */
export const MAX_OUTPUT_PIXELS = 8192 * 8192;

export const MIN_FACTOR = 2;
export const MAX_FACTOR = 16;

/** 완전히 투명한 픽셀은 RGB 값과 상관없이 같은 색으로 본다. */
export function pixelKey(data: Uint8ClampedArray, i: number): number {
  const a = data[i + 3];
  if (a === 0) return 0;
  // 부호 없는 32비트 정수로 RGBA를 묶는다 (a≠0이므로 0과 겹치지 않는다)
  return ((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | a) >>> 0;
}

/** 최근접 이웃(nearest neighbour) 정수배 확대. 원본의 한 픽셀이 factor×factor 블록이 된다. */
export function scaleNearest(img: RGBAImage, factor: number): RGBAImage {
  if (!Number.isInteger(factor) || factor < 1) throw new RangeError("factor must be a positive integer");
  const { width: w, height: h } = img;
  // Uint32Array로 보려면 시작 위치가 4의 배수여야 한다
  const src = img.data.byteOffset % 4 === 0 ? img.data : new Uint8ClampedArray(img.data);
  const ow = w * factor;
  const oh = h * factor;
  const out = new Uint8ClampedArray(ow * oh * 4);
  const srcU32 = new Uint32Array(src.buffer, src.byteOffset, w * h);
  const outU32 = new Uint32Array(out.buffer, 0, ow * oh);
  for (let y = 0; y < h; y++) {
    // 원본 한 줄을 확대한 한 줄을 만든 뒤, 그 줄을 factor번 복사한다
    const rowStart = y * factor * ow;
    for (let x = 0; x < w; x++) {
      const v = srcU32[y * w + x];
      const base = rowStart + x * factor;
      for (let k = 0; k < factor; k++) outU32[base + k] = v;
    }
    for (let r = 1; r < factor; r++) outU32.copyWithin(rowStart + r * ow, rowStart, rowStart + ow);
  }
  return { width: ow, height: oh, data: out };
}

/** 정수배로 줄인다: 각 factor×factor 블록의 왼쪽 위 픽셀을 쓴다 (이미 확대된 도트를 1배로 되돌릴 때). */
export function downscaleBlocks(img: RGBAImage, factor: number): RGBAImage {
  if (!Number.isInteger(factor) || factor < 1) throw new RangeError("factor must be a positive integer");
  const ow = Math.floor(img.width / factor);
  const oh = Math.floor(img.height / factor);
  const out = new Uint8ClampedArray(ow * oh * 4);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      const si = (y * factor * img.width + x * factor) * 4;
      const di = (y * ow + x) * 4;
      out[di] = img.data[si];
      out[di + 1] = img.data[si + 1];
      out[di + 2] = img.data[si + 2];
      out[di + 3] = img.data[si + 3];
    }
  }
  return { width: ow, height: oh, data: out };
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * 이미 정수배로 확대된 도트인지 추정해 "원래 한 픽셀이 몇 px인지"를 돌려준다 (확대되지 않았으면 1).
 *
 * 1. 가로 줄마다 같은 색이 이어지는 길이(run)를, 세로 줄마다도 같은 길이를 잰다.
 * 2. 모든 길이와 가로·세로 크기의 최대공약수(GCD)를 구한다. n배 확대한 이미지라면 모든 run이 n의 배수다.
 * 3. GCD가 우연히 맞았을 수도 있으므로, 그 크기로 줄였다가 다시 키운 결과가 원본과 똑같은지 확인한다.
 *    같지 않으면 GCD의 약수 중 큰 것부터 다시 확인한다.
 */
export function detectPixelSize(img: RGBAImage): number {
  const { width: w, height: h, data } = img;
  if (w < 2 || h < 2) return 1;
  let g = gcd(w, h);
  if (g === 1) return 1;

  // 가로 run
  for (let y = 0; y < h && g > 1; y++) {
    let run = 1;
    let prev = pixelKey(data, y * w * 4);
    for (let x = 1; x < w; x++) {
      const k = pixelKey(data, (y * w + x) * 4);
      if (k === prev) run++;
      else {
        g = gcd(g, run);
        if (g === 1) return 1;
        run = 1;
        prev = k;
      }
    }
    g = gcd(g, run);
  }
  // 세로 run
  for (let x = 0; x < w && g > 1; x++) {
    let run = 1;
    let prev = pixelKey(data, x * 4);
    for (let y = 1; y < h; y++) {
      const k = pixelKey(data, (y * w + x) * 4);
      if (k === prev) run++;
      else {
        g = gcd(g, run);
        if (g === 1) return 1;
        run = 1;
        prev = k;
      }
    }
    g = gcd(g, run);
  }
  if (g <= 1) return 1;

  // 큰 약수부터 검증
  for (let f = g; f > 1; f--) {
    if (g % f === 0 && isBlockUniform(img, f)) return f;
  }
  return 1;
}

/** 모든 f×f 블록이 한 가지 색으로만 이루어져 있는가 */
export function isBlockUniform(img: RGBAImage, f: number): boolean {
  const { width: w, height: h, data } = img;
  if (w % f !== 0 || h % f !== 0) return false;
  for (let y = 0; y < h; y++) {
    const by = y - (y % f);
    for (let x = 0; x < w; x++) {
      const bx = x - (x % f);
      if (pixelKey(data, (y * w + x) * 4) !== pixelKey(data, (by * w + bx) * 4)) return false;
    }
  }
  return true;
}

/** "긴 변을 N px 이하로" 맞출 때 쓸 수 있는 가장 큰 정수 배율 (최소 1) */
export function largestFactorToFit(width: number, height: number, target: number): number {
  const longest = Math.max(width, height);
  if (longest <= 0 || target <= 0) return 1;
  return Math.max(1, Math.floor(target / longest));
}

/** 결과 크기가 상한 안에 드는 가장 큰 배율 */
export function maxSafeFactor(width: number, height: number): number {
  let f = MAX_FACTOR;
  while (f > 1 && !fitsLimits(width * f, height * f)) f--;
  return f;
}

export function fitsLimits(width: number, height: number): boolean {
  return width <= MAX_OUTPUT_SIDE && height <= MAX_OUTPUT_SIDE && width * height <= MAX_OUTPUT_PIXELS;
}

export interface PaletteColor {
  r: number;
  g: number;
  b: number;
  a: number;
  count: number;
}

export interface Palette {
  /** 많이 쓰인 순으로 정렬, 최대 cap개 */
  colors: PaletteColor[];
  /** 실제 고유 색 수 (countLimit에 걸렸으면 그 이상) */
  unique: number;
  /** 고유 색이 cap보다 많아 목록이 잘렸는가 */
  truncated: boolean;
  /** 고유 색 세기를 countLimit에서 멈췄는가 (사진 같은 이미지) */
  stoppedCounting: boolean;
  /** 완전히 투명한 픽셀 수 */
  transparent: number;
  /** 반투명(0 < 알파 < 255) 픽셀 수 */
  semiTransparent: number;
}

/**
 * 쓰인 색과 픽셀 수를 센다. 완전히 투명한 픽셀은 색 목록에서 빼고 따로 센다.
 * 고유 색이 countLimit를 넘으면(사진 등) 세기를 멈춘다.
 */
export function extractPalette(img: RGBAImage, cap = 256, countLimit = 65536): Palette {
  const counts = new Map<number, number>();
  let transparent = 0;
  let semi = 0;
  let stopped = false;
  const d = img.data;
  const n = img.width * img.height;
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const a = d[i + 3];
    if (a === 0) {
      transparent++;
      continue;
    }
    if (a < 255) semi++;
    const k = pixelKey(d, i);
    const c = counts.get(k);
    if (c !== undefined) counts.set(k, c + 1);
    else if (counts.size < countLimit) counts.set(k, 1);
    else stopped = true;
  }
  const colors: PaletteColor[] = [];
  for (const [k, count] of counts) {
    colors.push({ r: k >>> 24, g: (k >>> 16) & 255, b: (k >>> 8) & 255, a: k & 255, count });
  }
  colors.sort((x, y) => y.count - x.count);
  return {
    colors: colors.slice(0, cap),
    unique: counts.size,
    truncated: counts.size > cap,
    stoppedCounting: stopped,
    transparent,
    semiTransparent: semi,
  };
}

export function toHex(c: { r: number; g: number; b: number }): string {
  return "#" + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, "0")).join("");
}
