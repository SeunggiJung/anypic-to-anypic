"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import { downloadBlob, zipBlobs } from "@/lib/download";
import type { Locale } from "@/lib/i18n/config";
import {
  detectPixelSize,
  downscaleBlocks,
  extractPalette,
  largestFactorToFit,
  maxSafeFactor,
  scaleNearest,
  toHex,
  type Palette,
  type RGBAImage,
} from "@/lib/tools/pixel-art-upscale/pixel";
import { cn } from "@/lib/utils";
import { DecodeError, decodeToRGBA, encodePng, stem } from "./imageIo";
import { PIXEL_STRINGS } from "./strings";

interface Item {
  id: number;
  name: string;
  img: RGBAImage;
  /** 추정한 원래 픽셀 크기 (1이면 확대되지 않은 원본) */
  native: number;
  /** 원래 크기로 되돌린 이미지 (native > 1일 때만) */
  restored: RGBAImage | null;
  palette: Palette;
  url: string;
}

type Mode = "factor" | "fit";

const FACTORS = [2, 3, 4, 5, 6, 8, 10, 12, 16];
const FIT_PRESETS = [128, 256, 512, 1024, 2048];
/** 결과 미리 보기를 만드는 최대 픽셀 수 (그보다 크면 내려받아서 확인) */
const PREVIEW_MAX_PIXELS = 4096 * 4096;
const MAX_FILES = 200;

const inputCls = "rounded-md border border-border bg-background px-2 py-1.5 text-sm";

let nextId = 1;

export default function PixelArtUpscaler({ lang }: { lang: Locale }) {
  const s = PIXEL_STRINGS[lang];
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("factor");
  const [factor, setFactor] = useState(4);
  const [fitTarget, setFitTarget] = useState(512);
  const [restore, setRestore] = useState(true);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [zipping, setZipping] = useState(false);
  const itemsRef = useRef<Item[]>([]);
  const previewRef = useRef<string | null>(null);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // 페이지를 떠날 때 미리 보기 URL 해제
  useEffect(
    () => () => {
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const anyRestorable = items.some((i) => i.restored);
  const factorChoices = anyRestorable && restore ? [1, ...FACTORS] : FACTORS;
  // 1×를 고른 뒤 되돌리기를 끄면 1×는 목록에서 사라지므로 2×로 본다
  const effFactor = factorChoices.includes(factor) ? factor : 2;

  const onFiles = useCallback(
    async (files: File[]) => {
      const list = files.slice(0, MAX_FILES);
      setStatus(s.loading(list.length));
      const added: Item[] = [];
      const errs: string[] = [];
      for (const file of list) {
        try {
          const img = await decodeToRGBA(file);
          const native = detectPixelSize(img);
          const restored = native > 1 ? downscaleBlocks(img, native) : null;
          added.push({
            id: nextId++,
            name: file.name,
            img,
            native,
            restored,
            palette: extractPalette(restored ?? img),
            url: URL.createObjectURL(file),
          });
        } catch (e) {
          const code = e instanceof DecodeError ? e.code : "decode";
          errs.push(s.failed(file.name, s.errors[code]));
        }
      }
      setItems((prev) => [...prev, ...added]);
      if (added.length) setSelectedId((cur) => cur ?? added[0].id);
      setErrors(errs);
      setStatus(s.loaded(added.length));
    },
    [s],
  );

  /** 이 항목에 실제로 쓸 바탕 이미지와 배율 */
  const planFor = useCallback(
    (it: Item) => {
      const base = restore && it.restored ? it.restored : it.img;
      const wanted = mode === "fit" ? largestFactorToFit(base.width, base.height, fitTarget) : effFactor;
      const cap = maxSafeFactor(base.width, base.height);
      const f = Math.min(wanted, cap);
      return { base, f, clamped: wanted > cap, w: base.width * f, h: base.height * f };
    },
    [restore, mode, fitTarget, effFactor],
  );

  const selected = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
  const plan = selected ? planFor(selected) : null;

  // 선택한 이미지의 결과 미리 보기 (실제 결과 PNG)
  const [preview, setPreview] = useState<{ key: string; url: string } | null>(null);
  const previewKey = selected && plan ? `${selected.id}:${plan.base === selected.img ? 0 : 1}:${plan.f}` : "";
  const previewTooBig = !!plan && plan.w * plan.h > PREVIEW_MAX_PIXELS;
  useEffect(() => {
    if (!selected || !plan || previewTooBig) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const blob = await encodePng(scaleNearest(plan.base, plan.f));
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        if (previewRef.current) URL.revokeObjectURL(previewRef.current);
        previewRef.current = url;
        setPreview({ key: previewKey, url });
      } catch {
        /* 미리 보기 실패는 무시 (다운로드에서 다시 시도) */
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // plan은 previewKey로 대표된다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey, previewTooBig]);

  function outName(it: Item, f: number) {
    return `${stem(it.name)}_${f}x.png`;
  }

  async function downloadOne(it: Item) {
    const p = planFor(it);
    const blob = await encodePng(scaleNearest(p.base, p.f));
    downloadBlob(blob, outName(it, p.f));
    setStatus(s.done(outName(it, p.f)));
  }

  async function downloadAll() {
    setZipping(true);
    setStatus(s.downloadingAll);
    try {
      const files: Array<{ name: string; blob: Blob }> = [];
      for (const it of items) {
        const p = planFor(it);
        files.push({ name: outName(it, p.f), blob: await encodePng(scaleNearest(p.base, p.f)) });
      }
      downloadBlob(await zipBlobs(files), s.zipName);
      setStatus(s.done(s.zipName));
    } finally {
      setZipping(false);
    }
  }

  function removeItem(id: number) {
    setItems((prev) => {
      const it = prev.find((x) => x.id === id);
      if (it) URL.revokeObjectURL(it.url);
      return prev.filter((x) => x.id !== id);
    });
    if (selectedId === id) setSelectedId(null);
  }

  function clearAll() {
    items.forEach((it) => URL.revokeObjectURL(it.url));
    setItems([]);
    setSelectedId(null);
    setErrors([]);
  }

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
      <p className="text-center text-xs text-muted">{s.privacy}</p>

      <Dropzone onFiles={onFiles} compact={items.length > 0} />
      <p className="-mt-3 text-center text-xs text-muted">{s.accepts}</p>

      {errors.length > 0 && (
        <ul className="space-y-1 rounded-xl border border-border bg-surface p-3 text-sm text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <section aria-labelledby="pa-options" className="rounded-xl border border-border bg-surface p-4">
        <h2 id="pa-options" className="mb-3 font-bold">
          {s.optionsHeading}
        </h2>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{s.modeLegend}</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {(["factor", "fit"] as const).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input type="radio" name="pa-mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
                {m === "factor" ? s.modeFactor : s.modeFit}
              </label>
            ))}
          </div>
        </fieldset>

        {mode === "factor" ? (
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold">{s.factorLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {factorChoices.map((f) => (
                <label
                  key={f}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                    effFactor === f ? "border-accent bg-accent-soft font-bold" : "border-border bg-background",
                  )}
                >
                  <input type="radio" name="pa-factor" value={f} checked={effFactor === f} onChange={() => setFactor(f)} className="sr-only" />
                  {f === 1 ? s.restoreOnly : `${f}×`}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div className="mt-4">
            <label htmlFor="pa-fit" className="mb-2 block text-sm font-semibold">
              {s.fitLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="pa-fit"
                type="number"
                min={1}
                max={16384}
                value={fitTarget}
                onChange={(e) => setFitTarget(Math.max(1, Math.min(16384, Math.floor(Number(e.target.value) || 1))))}
                className={cn(inputCls, "w-28")}
              />
              {FIT_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFitTarget(p)}
                  aria-pressed={fitTarget === p}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-sm",
                    fitTarget === p ? "border-accent bg-accent-soft font-bold" : "border-border bg-background",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
            {selected && plan && (
              <p className="mt-2 text-sm text-muted">
                {(() => {
                  const longest = Math.max(plan.base.width, plan.base.height);
                  return fitTarget % longest === 0 && fitTarget >= longest
                    ? s.fitExact(fitTarget, longest, fitTarget / longest)
                    : s.fitExplain(fitTarget, longest, largestFactorToFit(plan.base.width, plan.base.height, fitTarget));
                })()}
              </p>
            )}
          </div>
        )}

        <div className="mt-4">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={restore} onChange={(e) => setRestore(e.target.checked)} className="mt-1" aria-describedby="pa-restore-hint" />
            <span>{s.restoreLabel}</span>
          </label>
          <p id="pa-restore-hint" className="ml-6 mt-1 text-xs text-muted">
            {s.restoreHint}
          </p>
        </div>
      </section>

      {items.length > 0 && (
        <>
          <section aria-labelledby="pa-files" className="rounded-xl border border-border bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="pa-files" className="font-bold">
                {s.filesHeading} ({items.length})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={downloadAll}
                  disabled={zipping}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-on-accent hover:bg-accent-hover disabled:opacity-70"
                >
                  {zipping ? s.downloadingAll : s.downloadAll(items.length)}
                </button>
                <button type="button" onClick={clearAll} className="rounded-lg border border-border px-3 py-2 text-sm hover:border-accent">
                  {s.clear}
                </button>
              </div>
            </div>
            <ul className="divide-y divide-border">
              {items.map((it) => {
                const p = planFor(it);
                const isSel = selected?.id === it.id;
                return (
                  <li key={it.id} className={cn("flex flex-wrap items-center gap-3 py-2", isSel && "bg-accent-soft/50")}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(it.id)}
                      aria-pressed={isSel}
                      aria-label={s.select(it.name)}
                      className={cn("shrink-0 rounded border p-0.5", isSel ? "border-accent" : "border-border")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 blob URL 미리 보기 */}
                      <img src={it.url} alt="" className="h-10 w-10 object-contain [image-rendering:pixelated]" />
                    </button>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-semibold">{it.name}</p>
                      <p className="text-xs text-muted">
                        {it.img.width}×{it.img.height} {s.outSize(p.w, p.h, p.f)} ·{" "}
                        {it.native > 1 ? s.detected(it.native, it.restored!.width, it.restored!.height) : s.notDetected}
                      </p>
                      {p.clamped && <p className="text-xs text-danger">{s.clampNote(p.f)}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadOne(it)}
                      className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent"
                    >
                      {s.downloadOne}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(it.id)}
                      aria-label={s.remove(it.name)}
                      className="rounded-md px-2 py-1.5 text-muted hover:text-accent"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {selected && plan && (
            <section aria-labelledby="pa-preview" className="rounded-xl border border-border bg-surface p-4">
              <h2 id="pa-preview" className="mb-3 font-bold">
                {s.previewHeading} — <span className="font-normal">{selected.name}</span>
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <figure>
                  <figcaption className="mb-1 text-xs text-muted">{s.original(selected.img.width, selected.img.height)}</figcaption>
                  <div className="checker flex h-48 items-center justify-center overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 blob URL 미리 보기 */}
                    <img src={selected.url} alt="" className="max-h-full max-w-full [image-rendering:pixelated]" style={zoomStyle(selected.img)} />
                  </div>
                  <figcaption className="mb-1 mt-3 text-xs text-muted">{s.smooth}</figcaption>
                  <div className="checker flex h-48 items-center justify-center overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 blob URL 미리 보기 */}
                    <img src={selected.url} alt="" className="max-h-full max-w-full" style={zoomStyle(selected.img)} />
                  </div>
                </figure>
                <figure>
                  <figcaption className="mb-1 text-xs text-muted">{s.result(plan.w, plan.h)}</figcaption>
                  <div className="checker h-[26.75rem] overflow-auto rounded-lg border border-border">
                    {previewTooBig ? (
                      <p className="p-4 text-sm text-muted">{s.previewTooBig}</p>
                    ) : preview && preview.key === previewKey ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 결과 blob URL을 실제 크기로
                      <img src={preview.url} alt="" width={plan.w} height={plan.h} className="max-w-none [image-rendering:pixelated]" />
                    ) : (
                      <p className="p-4 text-sm text-muted">{s.previewWorking}</p>
                    )}
                  </div>
                </figure>
              </div>
            </section>
          )}

          {selected && <PaletteView palette={selected.palette} s={s} />}
        </>
      )}

      <style>{`.checker{background-color:var(--background);background-image:linear-gradient(45deg,rgba(128,128,128,.18) 25%,transparent 25%,transparent 75%,rgba(128,128,128,.18) 75%),linear-gradient(45deg,rgba(128,128,128,.18) 25%,transparent 25%,transparent 75%,rgba(128,128,128,.18) 75%);background-size:16px 16px;background-position:0 0,8px 8px}`}</style>
    </div>
  );
}

/** 원본을 상자(약 190px)에 맞도록 정수배로 보여 준다 */
function zoomStyle(img: RGBAImage) {
  const z = Math.max(1, Math.floor(184 / Math.max(img.width, img.height)));
  return { width: img.width * z, height: img.height * z };
}

function PaletteView({ palette, s }: { palette: Palette; s: (typeof PIXEL_STRINGS)["ko"] }) {
  const [copied, setCopied] = useState(false);
  const hexList = useMemo(() => palette.colors.map((c) => toHex(c)).join("\n"), [palette]);
  return (
    <section aria-labelledby="pa-palette" className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="pa-palette" className="font-bold">
          {s.paletteHeading}
        </h2>
        {palette.colors.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(hexList);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                /* 클립보드 권한이 없으면 조용히 무시 */
              }
            }}
            className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent"
          >
            {copied ? s.copied : s.copyHex}
          </button>
        )}
      </div>
      <p className="text-sm">{s.paletteSummary(palette.unique, palette.truncated, palette.stoppedCounting)}</p>
      <p className="text-xs text-muted">
        {s.transparentInfo(palette.transparent)}
        {palette.semiTransparent > 0 && <> · {s.semiInfo(palette.semiTransparent)}</>}
      </p>
      {palette.unique > 64 && <p className="mt-1 text-xs text-muted">{s.manyColorsWarn}</p>}
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {palette.colors.map((c) => {
          const hex = toHex(c);
          const label = s.swatch(hex, c.a, c.count);
          return (
            <li key={`${hex}-${c.a}`} title={label} className="flex items-center gap-1 rounded border border-border bg-background py-0.5 pl-0.5 pr-1.5">
              <span aria-hidden="true" className="inline-block h-5 w-5 rounded-sm border border-border" style={{ backgroundColor: `rgba(${c.r},${c.g},${c.b},${c.a / 255})` }} />
              <span className="font-mono text-[11px]">
                <span className="sr-only">{label}</span>
                <span aria-hidden="true">{hex}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
