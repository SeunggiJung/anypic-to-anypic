"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import NumberField from "@/components/NumberField";
import { DecodeError, decodeToRGBA, encodePng, stem } from "@/components/tools/pixel-art-upscale/imageIo";
import { downloadBlob, zipBlobs } from "@/lib/download";
import { computeGrid, cropRect, frameName, isRectTransparent, type RGBAImage } from "@/lib/tools/sprite-sheet/sheet";
import { cn } from "@/lib/utils";
import { CHECKER_STYLE, cssVar, fitZoom, toCanvas } from "./canvas";
import type { SpriteStrings } from "./strings";

const MAX_CELLS = 4096;
const field = "w-24 rounded-md border border-border bg-background px-2 py-1.5 text-sm";

interface Sheet {
  name: string;
  img: RGBAImage;
}

export default function SplitPanel({ s, active }: { s: SpriteStrings; active: boolean }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [mode, setMode] = useState<"size" | "count">("size");
  const [cellW, setCellW] = useState(32);
  const [cellH, setCellH] = useState(32);
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(4);
  const [margin, setMargin] = useState(0);
  const [spacing, setSpacing] = useState(0);
  const [skipEmpty, setSkipEmpty] = useState(true);
  const [base, setBase] = useState("frame");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      setError("");
      try {
        const img = await decodeToRGBA(file);
        setSheet({ name: file.name, img });
        setBase(stem(file.name));
        setStatus(s.loaded(1));
      } catch (e) {
        setError(s.failed(file.name, s.errors[e instanceof DecodeError ? e.code : "decode"]));
      }
    },
    [s],
  );

  const grid = useMemo(() => {
    if (!sheet) return null;
    const spec =
      mode === "size"
        ? { mode, cellW, cellH, margin, spacing }
        : { mode, cols, rows, margin, spacing };
    return computeGrid(sheet.img.width, sheet.img.height, spec);
  }, [sheet, mode, cellW, cellH, cols, rows, margin, spacing]);

  const cells = useMemo(() => grid?.cells.slice(0, MAX_CELLS) ?? [], [grid]);
  const empty = useMemo(() => (sheet ? cells.map((c) => isRectTransparent(sheet.img, c)) : []), [sheet, cells]);
  const exportCells = useMemo(() => (skipEmpty ? cells.filter((_, i) => !empty[i]) : cells), [cells, empty, skipEmpty]);
  const skipped = cells.length - exportCells.length;

  // 시트 전체를 담은 캔버스 (미리 보기와 애니메이션에서 같이 쓴다)
  const source = useMemo(() => (sheet && typeof document !== "undefined" ? toCanvas(sheet.img) : null), [sheet]);

  /* ---------------- 격자 미리 보기 ---------------- */
  const gridCanvas = useRef<HTMLCanvasElement>(null);
  const zoom = sheet ? fitZoom(sheet.img.width, sheet.img.height) : 1;
  useEffect(() => {
    const c = gridCanvas.current;
    if (!c || !sheet || !source || !grid) return;
    const W = Math.round(sheet.img.width * zoom);
    const H = Math.round(sheet.img.height * zoom);
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(source, 0, 0, W, H);

    const accent = cssVar("--accent", "#2563eb");
    const danger = cssVar("--danger", "#dc2626");
    // 남는 영역
    ctx.fillStyle = danger;
    ctx.globalAlpha = 0.18;
    if (grid.leftoverX > 0) ctx.fillRect(W - grid.leftoverX * zoom, 0, grid.leftoverX * zoom, H);
    if (grid.leftoverY > 0) ctx.fillRect(0, H - grid.leftoverY * zoom, W, grid.leftoverY * zoom);
    ctx.globalAlpha = 1;

    ctx.lineWidth = 1;
    cells.forEach((cell, i) => {
      const x = Math.round(cell.x * zoom) + 0.5;
      const y = Math.round(cell.y * zoom) + 0.5;
      const w = Math.max(1, Math.round(cell.w * zoom) - 1);
      const h = Math.max(1, Math.round(cell.h * zoom) - 1);
      if (empty[i] && skipEmpty) {
        ctx.strokeStyle = "rgba(128,128,128,.8)";
        ctx.strokeRect(x, y, w, h);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
        ctx.moveTo(x + w, y);
        ctx.lineTo(x, y + h);
        ctx.stroke();
      } else {
        ctx.strokeStyle = accent;
        ctx.strokeRect(x, y, w, h);
      }
    });
  }, [sheet, source, grid, cells, empty, skipEmpty, zoom]);

  /* ---------------- 애니메이션 미리 보기 ---------------- */
  const [fps, setFps] = useState(8);
  const [playing, setPlaying] = useState(
    () => typeof window !== "undefined" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [tick, setTick] = useState(0);
  const animCanvas = useRef<HTMLCanvasElement>(null);
  const n = exportCells.length;
  const frame = n ? tick % n : 0;
  useEffect(() => {
    if (!playing || n < 2) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000 / Math.max(1, fps));
    return () => clearInterval(id);
  }, [playing, fps, n]);
  const animZoom = grid && grid.cellW ? Math.max(1, Math.floor(192 / Math.max(grid.cellW, grid.cellH))) : 1;
  useEffect(() => {
    const c = animCanvas.current;
    const cell = exportCells[frame];
    if (!c || !source || !cell) return;
    c.width = cell.w * animZoom;
    c.height = cell.h * animZoom;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(source, cell.x, cell.y, cell.w, cell.h, 0, 0, c.width, c.height);
  }, [source, exportCells, frame, animZoom]);

  async function downloadFrames() {
    if (!sheet || !exportCells.length) return;
    setBusy(true);
    setStatus(s.working);
    try {
      const prefix = base.trim() || "frame";
      const files: Array<{ name: string; blob: Blob }> = [];
      for (let i = 0; i < exportCells.length; i++) {
        files.push({ name: frameName(prefix, i, exportCells.length), blob: await encodePng(cropRect(sheet.img, exportCells[i])) });
      }
      const zipName = `${prefix}_frames.zip`;
      downloadBlob(await zipBlobs(files), zipName);
      setStatus(s.done(zipName));
    } finally {
      setBusy(false);
    }
  }

  const numberRow = (label: string, value: number, set: (v: number) => void, min: number, hint?: string) => (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold">{label}</span>
      <NumberField label={label} value={value} min={min} max={16384} onChange={set} className={field} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );

  const leftoverIsMargin = grid && margin > 0 && grid.leftoverX === margin && grid.leftoverY === margin;

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
      {active && <Dropzone onFiles={onFiles} compact={!!sheet} single />}
      <p className="-mt-3 text-center text-xs text-muted">
        {sheet ? s.sheetInfo(sheet.name, sheet.img.width, sheet.img.height) : s.splitOne}
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <section aria-labelledby="ss-grid" className="rounded-xl border border-border bg-surface p-4">
        <h3 id="ss-grid" className="mb-3 font-bold">
          {s.gridHeading}
        </h3>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{s.gridModeLegend}</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {(["size", "count"] as const).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input type="radio" name="ss-mode" checked={mode === m} onChange={() => setMode(m)} />
                {m === "size" ? s.bySize : s.byCount}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {mode === "size" ? (
            <>
              {numberRow(s.cellW, cellW, setCellW, 1)}
              {numberRow(s.cellH, cellH, setCellH, 1)}
            </>
          ) : (
            <>
              {numberRow(s.cols, cols, setCols, 1)}
              {numberRow(s.rows, rows, setRows, 1)}
            </>
          )}
          {numberRow(s.margin, margin, setMargin, 0, s.marginHint)}
          {numberRow(s.spacing, spacing, setSpacing, 0, s.spacingHint)}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={skipEmpty} onChange={(e) => setSkipEmpty(e.target.checked)} />
            {s.skipEmpty}
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">{s.baseName}</span>
            <input
              type="text"
              value={base}
              maxLength={80}
              onChange={(e) => setBase(e.target.value.replace(/[\\/:*?"<>|]/g, ""))}
              className="w-48 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            />
          </label>
        </div>

        {grid && (
          <div className="mt-4 space-y-1 text-sm">
            {cells.length ? (
              <>
                <p>
                  {s.gridSummary(grid.cols, grid.rows, grid.cellW, grid.cellH)} · <strong>{s.frameCount(exportCells.length, skipped)}</strong>
                </p>
                {grid.cells.length > MAX_CELLS && <p className="text-danger">{s.tooManyCells(MAX_CELLS)}</p>}
                {(grid.leftoverX > 0 || grid.leftoverY > 0) && (
                  <p className="text-muted">{leftoverIsMargin ? s.leftoverMarginOnly : s.leftover(grid.leftoverX, grid.leftoverY)}</p>
                )}
              </>
            ) : (
              <p className="text-danger">{s.noCells}</p>
            )}
          </div>
        )}
      </section>

      {sheet && grid && cells.length > 0 && (
        <>
          <section aria-labelledby="ss-preview" className="rounded-xl border border-border bg-surface p-4">
            <h3 id="ss-preview" className="mb-2 font-bold">
              {s.previewHeading}
            </h3>
            <ul className="mb-2 flex flex-wrap gap-4 text-xs text-muted" aria-hidden="true">
              <li className="flex items-center gap-1">
                <span className="inline-block h-3 w-3 border border-accent" /> {s.legendCell}
              </li>
              <li className="flex items-center gap-1">
                <span className="inline-block h-3 w-3 border border-muted" /> {s.legendEmpty}
              </li>
              <li className="flex items-center gap-1">
                <span className="inline-block h-3 w-3 bg-danger/20" /> {s.legendLeft}
              </li>
            </ul>
            <div className="overflow-auto rounded-lg border border-border" style={CHECKER_STYLE}>
              <canvas ref={gridCanvas} role="img" aria-label={s.previewAlt(grid.cols, grid.rows)} className="block max-w-none [image-rendering:pixelated]" />
            </div>
          </section>

          {n > 0 && (
            <section aria-labelledby="ss-anim" className="rounded-xl border border-border bg-surface p-4">
              <h3 id="ss-anim" className="mb-2 font-bold">
                {s.animHeading}
              </h3>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-52 w-52 items-center justify-center rounded-lg border border-border" style={CHECKER_STYLE}>
                  <canvas ref={animCanvas} role="img" aria-label={s.animAlt} className="max-h-full max-w-full [image-rendering:pixelated]" />
                </div>
                <div className="space-y-3 text-sm">
                  <p aria-live="off" className="font-mono">
                    {s.frameOf(frame + 1, n)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    disabled={n < 2}
                    className="rounded-md border border-border px-3 py-1.5 hover:border-accent disabled:opacity-50"
                  >
                    {playing ? s.pause : s.play}
                  </button>
                  <label className="block">
                    <span className="mb-1 block font-semibold">{s.fps}</span>
                    <input
                      type="range"
                      min={1}
                      max={30}
                      value={fps}
                      onChange={(e) => setFps(Number(e.target.value))}
                      className="w-40 accent-[var(--accent)]"
                      aria-valuetext={`${fps} FPS`}
                    />
                    <span className="ml-2 font-mono">{fps}</span>
                  </label>
                </div>
              </div>
            </section>
          )}

          <button
            type="button"
            onClick={downloadFrames}
            disabled={busy || !exportCells.length}
            className={cn(
              "w-full rounded-xl bg-accent px-6 py-3 text-lg font-bold text-on-accent hover:bg-accent-hover disabled:opacity-70 sm:w-auto",
            )}
          >
            {busy ? s.working : s.downloadFrames(exportCells.length)}
          </button>
        </>
      )}
    </div>
  );
}
