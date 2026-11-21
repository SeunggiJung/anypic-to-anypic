"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import NumberField from "@/components/NumberField";
import { DecodeError, decodeToRGBA, encodePng, stem } from "@/components/tools/pixel-art-upscale/imageIo";
import { downloadBlob, zipBlobs } from "@/lib/download";
import { blit, packLayout, sheetJson, type RGBAImage } from "@/lib/tools/sprite-sheet/sheet";
import { CHECKER_STYLE, fitZoom, toCanvas } from "./canvas";
import type { SpriteStrings } from "./strings";

const MAX_FILES = 500;
const MAX_SIDE = 16384;
const MAX_PIXELS = 64 * 1024 * 1024;
const field = "w-24 rounded-md border border-border bg-background px-2 py-1.5 text-sm";

interface Frame {
  id: number;
  name: string;
  img: RGBAImage;
}

let nextId = 1;

/** 같은 이름이 겹치면 _2, _3을 붙인다 */
function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const c = (seen.get(n) ?? 0) + 1;
    seen.set(n, c);
    return c === 1 ? n : `${n}_${c}`;
  });
}

export default function PackPanel({ s, active }: { s: SpriteStrings; active: boolean }) {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [autoCols, setAutoCols] = useState(true);
  const [columns, setColumns] = useState(4);
  const [padding, setPadding] = useState(2);
  const [layout, setLayout] = useState<"grid" | "rows">("grid");
  const [name, setName] = useState("spritesheet");
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const onFiles = useCallback(
    async (files: File[]) => {
      const added: Frame[] = [];
      const errs: string[] = [];
      for (const file of files.slice(0, MAX_FILES)) {
        try {
          added.push({ id: nextId++, name: file.name, img: await decodeToRGBA(file) });
        } catch (e) {
          errs.push(s.failed(file.name, s.errors[e instanceof DecodeError ? e.code : "decode"]));
        }
      }
      setFrames((prev) => [...prev, ...added].slice(0, MAX_FILES));
      setErrors(errs);
      setStatus(s.loaded(added.length));
    },
    [s],
  );

  const result = useMemo(
    () => packLayout(frames.map((f) => ({ w: f.img.width, h: f.img.height })), { columns: autoCols ? "auto" : columns, padding, layout }),
    [frames, autoCols, columns, padding, layout],
  );
  const tooBig = result.width > MAX_SIDE || result.height > MAX_SIDE || result.width * result.height > MAX_PIXELS;

  const sheet = useMemo<RGBAImage | null>(() => {
    if (!frames.length || tooBig) return null;
    const img: RGBAImage = { width: result.width, height: result.height, data: new Uint8ClampedArray(result.width * result.height * 4) };
    frames.forEach((f, i) => blit(img, f.img, result.rects[i].x, result.rects[i].y));
    return img;
  }, [frames, result, tooBig]);

  const names = useMemo(() => uniqueNames(frames.map((f) => stem(f.name))), [frames]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !sheet) return;
    const z = fitZoom(sheet.width, sheet.height, 720, 720, 4);
    c.width = Math.max(1, Math.round(sheet.width * z));
    c.height = Math.max(1, Math.round(sheet.height * z));
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(toCanvas(sheet), 0, 0, c.width, c.height);
  }, [sheet]);

  function move(i: number, d: -1 | 1) {
    setFrames((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const next = prev.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function sortByName() {
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    setFrames((prev) => prev.slice().sort((a, b) => collator.compare(a.name, b.name)));
  }

  const fileBase = name.trim() || "spritesheet";
  const jsonBlob = () =>
    new Blob([JSON.stringify(sheetJson(names, result), null, 2)], { type: "application/json" });

  async function run(kind: "png" | "json" | "zip") {
    if (!sheet) return;
    setBusy(true);
    setStatus(s.working);
    try {
      if (kind === "json") {
        downloadBlob(jsonBlob(), `${fileBase}.json`);
        setStatus(s.done(`${fileBase}.json`));
        return;
      }
      const png = await encodePng(sheet);
      if (kind === "png") {
        downloadBlob(png, `${fileBase}.png`);
        setStatus(s.done(`${fileBase}.png`));
      } else {
        const zip = await zipBlobs([
          { name: `${fileBase}.png`, blob: png },
          { name: `${fileBase}.json`, blob: jsonBlob() },
        ]);
        downloadBlob(zip, `${fileBase}.zip`);
        setStatus(s.done(`${fileBase}.zip`));
      }
    } finally {
      setBusy(false);
    }
  }

  const maxW = frames.length ? Math.max(...frames.map((f) => f.img.width)) : 0;
  const maxH = frames.length ? Math.max(...frames.map((f) => f.img.height)) : 0;
  const btn = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-50";

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
      {active && <Dropzone onFiles={onFiles} compact={frames.length > 0} />}
      <p className="-mt-3 text-center text-xs text-muted">{s.packIntro}</p>
      {errors.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {frames.length > 0 && (
        <section aria-labelledby="sp-frames" className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 id="sp-frames" className="font-bold">
              {s.framesHeading} ({frames.length})
            </h3>
            <div className="flex gap-2">
              <button type="button" onClick={sortByName} className={btn}>
                {s.sortByName}
              </button>
              <button type="button" onClick={() => setFrames([])} className={btn}>
                {s.clear}
              </button>
            </div>
          </div>
          <ol className="max-h-72 divide-y divide-border overflow-auto text-sm">
            {frames.map((f, i) => (
              <li key={f.id} className="flex items-center gap-2 py-1.5">
                <span className="w-10 shrink-0 font-mono text-xs text-muted">{String(i).padStart(3, "0")}</span>
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="shrink-0 text-xs text-muted">
                  {f.img.width}×{f.img.height}
                </span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={s.moveUp(f.name)} className="rounded px-1.5 hover:text-accent disabled:opacity-30">
                  <span aria-hidden="true">↑</span>
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === frames.length - 1}
                  aria-label={s.moveDown(f.name)}
                  className="rounded px-1.5 hover:text-accent disabled:opacity-30"
                >
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFrames((prev) => prev.filter((x) => x.id !== f.id))}
                  aria-label={s.remove(f.name)}
                  className="rounded px-1.5 text-muted hover:text-danger"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="sp-layout" className="rounded-xl border border-border bg-surface p-4">
        <h3 id="sp-layout" className="mb-3 font-bold">
          {s.packHeading}
        </h3>
        <div className="flex flex-wrap items-end gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={autoCols} onChange={(e) => setAutoCols(e.target.checked)} />
            {s.autoCols}
          </label>
          {!autoCols && (
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">{s.columns}</span>
              <NumberField label={s.columns} value={columns} min={1} max={MAX_FILES} onChange={setColumns} className={field} />
            </label>
          )}
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">{s.padding}</span>
            <NumberField label={s.padding} value={padding} min={0} max={256} onChange={setPadding} className={field} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">{s.sheetName}</span>
            <input
              type="text"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ""))}
              className="w-48 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-muted">{s.paddingHint}</p>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-semibold">{s.layoutLegend}</legend>
          <div className="space-y-2 text-sm">
            {(["grid", "rows"] as const).map((l) => (
              <label key={l} className="flex items-start gap-2">
                <input type="radio" name="sp-layout" checked={layout === l} onChange={() => setLayout(l)} className="mt-1" />
                {l === "grid" ? s.layoutGrid : s.layoutRows}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {frames.length > 0 && (
        <section aria-labelledby="sp-result" className="rounded-xl border border-border bg-surface p-4">
          <h3 id="sp-result" className="mb-2 font-bold">
            {s.sheetSize(result.width, result.height, result.columns)}
          </h3>
          {tooBig ? (
            <p className="text-sm text-danger">{s.sheetTooBig}</p>
          ) : (
            <>
              {layout === "grid" && <p className="mb-2 text-sm text-muted">{s.resplitHint(maxW, maxH, padding)}</p>}
              <div className="overflow-auto rounded-lg border border-border" style={CHECKER_STYLE}>
                <canvas ref={canvasRef} role="img" aria-label={s.sheetAlt(frames.length)} className="block max-w-none [image-rendering:pixelated]" />
              </div>
              <p className="mt-2 text-xs text-muted">{s.jsonHint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => run("zip")}
                  disabled={busy}
                  className="rounded-lg bg-accent px-4 py-2 font-bold text-on-accent hover:bg-accent-hover disabled:opacity-70"
                >
                  {busy ? s.working : s.downloadZip}
                </button>
                <button type="button" onClick={() => run("png")} disabled={busy} className={btn}>
                  {s.downloadPng}
                </button>
                <button type="button" onClick={() => run("json")} disabled={busy} className={btn}>
                  {s.downloadJson}
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
