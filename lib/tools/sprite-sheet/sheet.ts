/**
 * 스프라이트 시트 자르기(격자 계산)와 합치기(배치 계산).
 * 브라우저 API에 의존하지 않는 순수 함수.
 *
 * 용어 (Tiled 등의 타일셋 설정과 같은 뜻):
 * - margin(바깥 여백): 시트 가장자리와 첫 칸 사이의 간격
 * - spacing(칸 간격): 이웃한 칸 사이의 간격
 */

export interface RGBAImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Cell extends Rect {
  col: number;
  row: number;
  index: number;
}

export type GridSpec =
  | { mode: "size"; cellW: number; cellH: number; margin: number; spacing: number }
  | { mode: "count"; cols: number; rows: number; margin: number; spacing: number };

export interface GridResult {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  cells: Cell[];
  /** 격자가 덮지 못하고 오른쪽·아래에 남는 px (0이면 딱 맞음) */
  leftoverX: number;
  leftoverY: number;
}

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

/**
 * 격자를 계산한다.
 * - 칸 크기 모드: 왼쪽·위 margin에서 시작해 cellW+spacing 간격으로 들어가는 만큼 칸을 만든다.
 *   남는 오른쪽·아래 영역은 버린다 (leftover로 알려 준다).
 * - 칸 개수 모드: 네 변 모두 margin이 있다고 보고, 나머지를 cols×rows로 나눈다.
 *   나누어떨어지지 않으면 칸 크기를 내림하고 남는 px을 leftover로 알려 준다.
 */
export function computeGrid(imgW: number, imgH: number, spec: GridSpec): GridResult {
  const margin = nonNeg(spec.margin);
  const spacing = nonNeg(spec.spacing);
  let cols: number, rows: number, cellW: number, cellH: number;

  if (spec.mode === "size") {
    cellW = nonNeg(spec.cellW);
    cellH = nonNeg(spec.cellH);
    if (!cellW || !cellH) return empty();
    cols = Math.max(0, Math.floor((imgW - margin + spacing) / (cellW + spacing)));
    rows = Math.max(0, Math.floor((imgH - margin + spacing) / (cellH + spacing)));
  } else {
    cols = nonNeg(spec.cols);
    rows = nonNeg(spec.rows);
    if (!cols || !rows) return empty();
    cellW = Math.floor((imgW - 2 * margin - spacing * (cols - 1)) / cols);
    cellH = Math.floor((imgH - 2 * margin - spacing * (rows - 1)) / rows);
    if (cellW <= 0 || cellH <= 0) return empty();
  }
  if (!cols || !rows) return { ...empty(), cellW, cellH };

  const cells: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        x: margin + c * (cellW + spacing),
        y: margin + r * (cellH + spacing),
        w: cellW,
        h: cellH,
        col: c,
        row: r,
        index: cells.length,
      });
    }
  }
  const usedW = margin + cols * cellW + (cols - 1) * spacing;
  const usedH = margin + rows * cellH + (rows - 1) * spacing;
  return { cols, rows, cellW, cellH, cells, leftoverX: imgW - usedW, leftoverY: imgH - usedH };

  function empty(): GridResult {
    return { cols: 0, rows: 0, cellW: 0, cellH: 0, cells: [], leftoverX: 0, leftoverY: 0 };
  }
}

/** 사각형 안의 모든 픽셀이 완전히 투명한가 */
export function isRectTransparent(img: RGBAImage, r: Rect): boolean {
  for (let y = r.y; y < r.y + r.h; y++) {
    let i = (y * img.width + r.x) * 4 + 3;
    for (let x = 0; x < r.w; x++, i += 4) {
      if (img.data[i] !== 0) return false;
    }
  }
  return true;
}

/** 사각형 영역을 잘라 새 이미지로 */
export function cropRect(img: RGBAImage, r: Rect): RGBAImage {
  const out = new Uint8ClampedArray(r.w * r.h * 4);
  for (let y = 0; y < r.h; y++) {
    const s = ((r.y + y) * img.width + r.x) * 4;
    out.set(img.data.subarray(s, s + r.w * 4), y * r.w * 4);
  }
  return { width: r.w, height: r.h, data: out };
}

/** 다른 이미지를 (x, y)에 그대로 복사한다 (합성 없이 덮어쓰기) */
export function blit(dst: RGBAImage, src: RGBAImage, x: number, y: number): void {
  for (let row = 0; row < src.height; row++) {
    const s = row * src.width * 4;
    dst.data.set(src.data.subarray(s, s + src.width * 4), ((y + row) * dst.width + x) * 4);
  }
}

/** name_000.png 형식의 프레임 파일 이름. 자릿수는 최소 3, 개수가 많으면 늘린다. */
export function frameName(base: string, index: number, total: number): string {
  const digits = Math.max(3, String(Math.max(0, total - 1)).length);
  return `${base}_${String(index).padStart(digits, "0")}.png`;
}

/* ---------------------------------- 합치기 ---------------------------------- */

export interface PackOptions {
  /** 열 수. "auto"면 결과 시트가 정사각형에 가깝도록 고른다 */
  columns: number | "auto";
  /** 프레임 사이와 시트 가장자리에 두는 투명 여백(px) */
  padding: number;
  /**
   * "grid": 모든 칸을 가장 큰 프레임 크기로 맞춘다 (엔진의 격자 자르기로 다시 나눌 수 있다). 프레임은 칸 가운데.
   * "rows": 줄마다 프레임 폭대로 붙인다 (더 촘촘하지만 JSON 좌표가 필요하다).
   */
  layout: "grid" | "rows";
}

export interface PackResult {
  width: number;
  height: number;
  columns: number;
  /** 입력 순서대로 각 프레임이 놓인 위치 */
  rects: Rect[];
}

export function packLayout(sizes: Array<{ w: number; h: number }>, opts: PackOptions): PackResult {
  const n = sizes.length;
  if (!n) return { width: 0, height: 0, columns: 0, rects: [] };
  const columns = opts.columns === "auto" ? autoColumns(sizes, opts) : Math.min(n, Math.max(1, Math.floor(opts.columns)));
  return layoutWith(sizes, columns, opts);
}

function layoutWith(sizes: Array<{ w: number; h: number }>, columns: number, opts: PackOptions): PackResult {
  const pad = nonNeg(opts.padding);
  const rects: Rect[] = [];
  const rowsCount = Math.ceil(sizes.length / columns);

  if (opts.layout === "grid") {
    const cw = Math.max(...sizes.map((s) => s.w));
    const ch = Math.max(...sizes.map((s) => s.h));
    sizes.forEach((s, i) => {
      const c = i % columns;
      const r = Math.floor(i / columns);
      rects.push({
        x: pad + c * (cw + pad) + Math.floor((cw - s.w) / 2),
        y: pad + r * (ch + pad) + Math.floor((ch - s.h) / 2),
        w: s.w,
        h: s.h,
      });
    });
    return {
      width: pad + columns * (cw + pad),
      height: pad + rowsCount * (ch + pad),
      columns,
      rects,
    };
  }

  let y = pad;
  let width = 0;
  for (let r = 0; r < rowsCount; r++) {
    const row = sizes.slice(r * columns, (r + 1) * columns);
    let x = pad;
    for (const s of row) {
      rects.push({ x, y, w: s.w, h: s.h });
      x += s.w + pad;
    }
    width = Math.max(width, x);
    y += Math.max(...row.map((s) => s.h)) + pad;
  }
  return { width, height: y, columns, rects };
}

/** 결과 시트의 긴 변이 가장 짧아지는 열 수 (같으면 넓이가 작은 쪽) */
function autoColumns(sizes: Array<{ w: number; h: number }>, opts: PackOptions): number {
  let best = 1;
  let bestKey = [Infinity, Infinity];
  for (let c = 1; c <= sizes.length; c++) {
    const { width, height } = layoutWith(sizes, c, opts);
    const key = [Math.max(width, height), width * height];
    if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) {
      best = c;
      bestKey = key;
    }
  }
  return best;
}

export interface SheetJson {
  frames: Array<{ name: string } & Rect>;
  size: { w: number; h: number };
}

export function sheetJson(names: string[], result: PackResult): SheetJson {
  return {
    frames: result.rects.map((r, i) => ({ name: names[i], x: r.x, y: r.y, w: r.w, h: r.h })),
    size: { w: result.width, h: result.height },
  };
}
