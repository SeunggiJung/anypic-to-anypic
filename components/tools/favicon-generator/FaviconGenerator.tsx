"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import { downloadBlob, zipBlobs } from "@/lib/download";
import type { Locale } from "@/lib/i18n/config";
import { encodeMultiIco } from "@/lib/tools/favicon-generator/ico";
import { MAX_PADDING, type IconFit } from "@/lib/tools/favicon-generator/layout";
import {
  DEFAULT_ICO_SIZES,
  ICO_SIZE_CHOICES,
  PNG_OUTPUTS,
  buildHtmlSnippet,
  buildManifest,
} from "@/lib/tools/favicon-generator/manifest";
import { cn, formatBytes } from "@/lib/utils";
import { canvasToPng, decodeSource, renderIcon, type DecodedSource, type RenderOptions } from "./render";
import { STRINGS } from "./strings";

interface Settings {
  fit: IconFit;
  padding: number;
  transparent: boolean;
  bgColor: string;
  appleBg: string;
  pixelArt: boolean;
  icoSizes: number[];
  includeSvg: boolean;
  name: string;
  themeColor: string;
  basePath: string;
}

const DEFAULTS: Settings = {
  fit: "contain",
  padding: 0,
  transparent: true,
  bgColor: "#ffffff",
  appleBg: "#ffffff",
  pixelArt: false,
  icoSizes: [...DEFAULT_ICO_SIZES],
  includeSvg: true,
  name: "",
  themeColor: "#ffffff",
  basePath: "/",
};

/** 미리 보기에 쓰는 크기 */
const PREVIEW_SIZES = [16, 32, 48, 180, 192, 512] as const;

interface OutputFile {
  name: string;
  blob: Blob;
}

interface Generated {
  files: OutputFile[];
  ico: Blob;
  previews: Record<number, string>;
  html: string;
  manifest: string;
}

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "generating" } | { kind: "ready"; count: number } | { kind: "error"; message: string };

const input = "rounded-lg border border-border bg-background px-2 py-1.5 text-sm";

export default function FaviconGenerator({ lang }: { lang: Locale }) {
  const s = STRINGS[lang];
  const uid = useId();
  const [source, setSource] = useState<(DecodedSource & { fileName: string }) | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [result, setResult] = useState<Generated | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const urlsRef = useRef<string[]>([]);

  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const onFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setStatus({ kind: "loading" });
      try {
        const decoded = await decodeSource(file);
        setSource({ ...decoded, fileName: file.name });
      } catch {
        setStatus({ kind: "error", message: s.errorDecode });
      }
    },
    [s.errorDecode],
  );

  // 원본이나 옵션이 바뀌면 모든 아이콘을 다시 만든다 (슬라이더 조작 중에는 잠깐 기다렸다가)
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setStatus({ kind: "generating" });
      try {
        const base: RenderOptions = {
          fit: settings.fit,
          padding: settings.padding,
          pixelArt: settings.pixelArt,
          background: settings.transparent ? null : settings.bgColor,
        };
        const png = (size: number, opts: RenderOptions = base) => canvasToPng(renderIcon(source, size, opts));

        const icoSizes = [...settings.icoSizes].sort((a, b) => a - b);
        const icoImages = await Promise.all(
          icoSizes.map(async (size) => ({ width: size, height: size, png: new Uint8Array(await (await png(size)).arrayBuffer()) })),
        );
        const ico = new Blob([encodeMultiIco(icoImages) as BlobPart], { type: "image/x-icon" });

        const pngFiles: Record<number, Blob> = {};
        for (const o of PNG_OUTPUTS) {
          // apple-touch-icon은 투명을 쓰지 않는다
          pngFiles[o.size] = await png(o.size, o.size === 180 ? { ...base, background: base.background ?? settings.appleBg } : base);
        }
        const previewBlobs: Record<number, Blob> = { ...pngFiles };
        for (const size of [16, 32, 48]) previewBlobs[size] = await png(size);

        const hasSvg = !!source.svgText && settings.includeSvg;
        const manifest = buildManifest({
          name: settings.name,
          themeColor: settings.themeColor,
          backgroundColor: settings.transparent ? settings.appleBg : settings.bgColor,
          basePath: settings.basePath,
        });
        const html = buildHtmlSnippet({ hasSvg, themeColor: settings.themeColor, basePath: settings.basePath });

        const files: OutputFile[] = [{ name: "favicon.ico", blob: ico }];
        if (hasSvg) files.push({ name: "icon.svg", blob: new Blob([source.svgText!], { type: "image/svg+xml" }) });
        for (const o of PNG_OUTPUTS) files.push({ name: o.name, blob: pngFiles[o.size] });
        files.push({ name: "site.webmanifest", blob: new Blob([manifest], { type: "application/manifest+json" }) });

        if (cancelled) return;
        const previews: Record<number, string> = {};
        for (const size of PREVIEW_SIZES) previews[size] = URL.createObjectURL(previewBlobs[size]);
        urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        urlsRef.current = Object.values(previews);

        setResult({ files, ico, previews, html, manifest });
        setStatus({ kind: "ready", count: files.length });
      } catch {
        if (!cancelled) setStatus({ kind: "error", message: s.errorGenerate });
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [source, settings, s.errorGenerate]);

  useEffect(() => () => urlsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function downloadZip() {
    if (!result) return;
    downloadBlob(await zipBlobs(result.files), s.zipName);
  }

  async function copyHtml() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.html);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function toggleIcoSize(size: number, on: boolean) {
    const next = on ? [...settings.icoSizes, size] : settings.icoSizes.filter((x) => x !== size);
    if (next.length) set("icoSizes", next);
  }

  const statusText =
    status.kind === "loading"
      ? s.loading
      : status.kind === "generating"
        ? s.generating
        : status.kind === "ready"
          ? s.ready(status.count)
          : status.kind === "error"
            ? status.message
            : "";

  const icoSizesText = [...settings.icoSizes].sort((a, b) => a - b).join("·");
  const p = result?.previews;

  return (
    <div className="space-y-6">
      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-success" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>
          <strong className="font-semibold text-foreground">{s.privacyBadge}.</strong> {s.privacyDetail}
        </span>
      </p>

      <Dropzone onFiles={onFiles} compact={!!source} single />

      <div role="status" aria-live="polite" className={cn("text-sm", status.kind === "error" ? "font-medium text-red-600 dark:text-red-400" : "text-muted")}>
        {statusText}
      </div>

      {source && (
        <>
          <div className="space-y-1 text-sm">
            <p className="text-muted">{s.source(source.fileName, source.naturalWidth, source.naturalHeight)}</p>
            {source.naturalWidth !== source.naturalHeight && <p>{s.notSquare}</p>}
            {!source.svgText && Math.max(source.naturalWidth, source.naturalHeight) < 512 && <p>{s.small(Math.max(source.naturalWidth, source.naturalHeight))}</p>}
          </div>

          <section aria-labelledby={`${uid}-opts`} className="rounded-xl border border-border bg-surface p-4">
            <h2 id={`${uid}-opts`} className="mb-3 font-bold">
              {s.optionsHeading}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="mb-1 text-sm font-medium">{s.fit}</legend>
                {(["contain", "cover"] as const).map((f) => (
                  <label key={f} className="flex items-center gap-2 text-sm">
                    <input type="radio" name={`${uid}-fit`} checked={settings.fit === f} onChange={() => set("fit", f)} className="accent-[var(--accent)]" />
                    {f === "contain" ? s.fitContain : s.fitCover}
                  </label>
                ))}
              </fieldset>

              <div>
                <label htmlFor={`${uid}-pad`} className="mb-1 flex justify-between text-sm font-medium">
                  <span>{s.padding}</span>
                  <span className="tabular-nums text-muted">{settings.padding}%</span>
                </label>
                <input
                  id={`${uid}-pad`}
                  type="range"
                  min={0}
                  max={MAX_PADDING}
                  step={1}
                  value={settings.padding}
                  onChange={(e) => set("padding", Number(e.target.value))}
                  aria-describedby={`${uid}-pad-hint`}
                  className="w-full accent-[var(--accent)]"
                />
                <p id={`${uid}-pad-hint`} className="text-xs text-muted">
                  {s.paddingHint}
                </p>
              </div>

              <fieldset>
                <legend className="mb-1 text-sm font-medium">{s.background}</legend>
                <label className="flex items-center gap-2 text-sm">
                  <input type="radio" name={`${uid}-bg`} checked={settings.transparent} onChange={() => set("transparent", true)} className="accent-[var(--accent)]" />
                  {s.bgTransparent}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="radio" name={`${uid}-bg`} checked={!settings.transparent} onChange={() => set("transparent", false)} className="accent-[var(--accent)]" />
                  {s.bgColor}
                </label>
                {!settings.transparent && (
                  <label className="mt-2 flex items-center gap-2 text-sm">
                    <input type="color" value={settings.bgColor} onChange={(e) => set("bgColor", e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-border" />
                    <span>{s.bgColorLabel}</span>
                  </label>
                )}
              </fieldset>

              {settings.transparent && (
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="color" value={settings.appleBg} onChange={(e) => set("appleBg", e.target.value)} aria-describedby={`${uid}-apple-hint`} className="h-8 w-12 shrink-0 cursor-pointer rounded border border-border" />
                    <span>{s.appleBg}</span>
                  </label>
                  <p id={`${uid}-apple-hint`} className="mt-1 text-xs text-muted">
                    {s.appleBgHint}
                  </p>
                </div>
              )}

              <div>
                <label className="flex items-start gap-2 text-sm font-medium">
                  <input type="checkbox" checked={settings.pixelArt} onChange={(e) => set("pixelArt", e.target.checked)} aria-describedby={`${uid}-px-hint`} className="mt-1 accent-[var(--accent)]" />
                  <span>{s.pixelArt}</span>
                </label>
                <p id={`${uid}-px-hint`} className="mt-1 text-xs text-muted">
                  {s.pixelArtHint}
                </p>
              </div>

              <fieldset aria-describedby={`${uid}-ico-hint`}>
                <legend className="mb-1 text-sm font-medium">{s.icoSizes}</legend>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {ICO_SIZE_CHOICES.map((size) => (
                    <label key={size} className="flex items-center gap-1 text-sm tabular-nums">
                      <input
                        type="checkbox"
                        checked={settings.icoSizes.includes(size)}
                        onChange={(e) => toggleIcoSize(size, e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      {size}
                    </label>
                  ))}
                </div>
                <p id={`${uid}-ico-hint`} className="mt-1 text-xs text-muted">
                  {s.icoSizesHint}
                </p>
              </fieldset>

              {source.svgText && (
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={settings.includeSvg} onChange={(e) => set("includeSvg", e.target.checked)} className="accent-[var(--accent)]" />
                  {s.includeSvg}
                </label>
              )}

              <label className="block text-sm font-medium">
                <span className="mb-1 block">{s.siteName}</span>
                <input type="text" value={settings.name} maxLength={60} onChange={(e) => set("name", e.target.value)} className={cn(input, "w-full")} />
              </label>

              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="color" value={settings.themeColor} onChange={(e) => set("themeColor", e.target.value)} className="h-8 w-12 shrink-0 cursor-pointer rounded border border-border" />
                <span>{s.themeColor}</span>
              </label>

              <div>
                <label htmlFor={`${uid}-base`} className="mb-1 block text-sm font-medium">
                  {s.basePath}
                </label>
                <input
                  id={`${uid}-base`}
                  type="text"
                  value={settings.basePath}
                  maxLength={200}
                  onChange={(e) => set("basePath", e.target.value)}
                  aria-describedby={`${uid}-base-hint`}
                  className={cn(input, "w-full font-mono")}
                />
                <p id={`${uid}-base-hint`} className="mt-1 text-xs text-muted">
                  {s.basePathHint}
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {source && p && result && (
        <>
          <section aria-labelledby={`${uid}-prev`} className="rounded-xl border border-border bg-surface p-4">
            <h2 id={`${uid}-prev`} className="mb-1 font-bold">
              {s.previewHeading}
            </h2>
            <p className="mb-4 text-xs text-muted">{s.previewNote}</p>

            <div className="space-y-6">
              <figure>
                <figcaption className="mb-1 text-xs text-muted">{s.tabMock}</figcaption>
                <div className="flex gap-1 rounded-t-lg bg-border/60 px-2 pt-2">
                  {[false, true].map((dark) => (
                    <div key={String(dark)} className={cn("flex w-44 items-center gap-2 rounded-t-md px-3 py-2 text-xs", dark ? "bg-stone-800 text-stone-100" : "bg-white text-stone-800")}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                      <img src={p[16]} width={16} height={16} alt={dark ? "" : s.previewAlt(16)} className="shrink-0" />
                      <span className="truncate">{s.tabTitle}</span>
                    </div>
                  ))}
                </div>
              </figure>

              <div className="flex flex-wrap items-end gap-6">
                {[16, 32, 48].map((size) => (
                  <figure key={size} className="text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                    <img src={p[size]} width={size} height={size} alt={s.previewAlt(size)} className="mx-auto" />
                    <figcaption className="mt-1 text-xs tabular-nums text-muted">{size}px</figcaption>
                  </figure>
                ))}
                {[16, 32].map((size) => (
                  <figure key={`z${size}`} className="text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                    <img src={p[size]} width={size * 4} height={size * 4} alt={s.zoomed(size)} className="mx-auto border border-border [image-rendering:pixelated]" />
                    <figcaption className="mt-1 text-xs text-muted">{s.zoomed(size)}</figcaption>
                  </figure>
                ))}
              </div>

              <div className="flex flex-wrap items-end gap-6">
                <figure className="text-center">
                  <div className="rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                    <img src={p[180]} width={180} height={180} alt={s.previewAlt(180)} className="rounded-[40px]" />
                  </div>
                  <figcaption className="mt-1 text-xs text-muted">{s.iosMock}</figcaption>
                </figure>
                <figure className="text-center">
                  <div className="rounded-2xl bg-stone-700 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                    <img src={p[192]} width={192} height={192} alt={s.previewAlt(192)} className="rounded-full" />
                  </div>
                  <figcaption className="mt-1 text-xs text-muted">{s.androidMock}</figcaption>
                </figure>
                <figure className="text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob URL */}
                  <img src={p[512]} width={128} height={128} alt={s.previewAlt(512)} className="mx-auto border border-border" />
                  <figcaption className="mt-1 text-xs text-muted">{s.large}</figcaption>
                </figure>
              </div>
            </div>
          </section>

          <section aria-labelledby={`${uid}-dl`} className="space-y-4">
            <h2 id={`${uid}-dl`} className="text-xl font-bold">
              {s.downloadHeading}
            </h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={downloadZip}
                className="rounded-xl bg-accent px-6 py-3 text-lg font-bold text-on-accent transition-colors hover:bg-accent-hover"
              >
                {s.downloadZip}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(result.ico, "favicon.ico")}
                aria-describedby={`${uid}-ico-only`}
                className="rounded-xl border border-border bg-surface px-5 py-3 font-bold hover:border-accent"
              >
                {s.downloadIco}
              </button>
            </div>
            <p id={`${uid}-ico-only`} className="text-xs text-muted">
              {s.icoOnlyHint}
            </p>

            <table className="w-full text-left text-sm">
              <caption className="mb-1 text-left font-medium">{s.zipContents}</caption>
              <thead className="text-xs text-muted">
                <tr>
                  <th scope="col" className="py-1 pr-3 font-medium">{s.fileTable.name}</th>
                  <th scope="col" className="py-1 pr-3 font-medium">{s.fileTable.purpose}</th>
                  <th scope="col" className="py-1 text-right font-medium">{s.fileTable.size}</th>
                </tr>
              </thead>
              <tbody>
                {result.files.map((f) => (
                  <tr key={f.name} className="border-t border-border">
                    <td className="py-1.5 pr-3 font-mono text-xs">{f.name}</td>
                    <td className="py-1.5 pr-3">{s.purposes[f.name]?.(icoSizesText)}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatBytes(f.blob.size)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-labelledby={`${uid}-html`} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id={`${uid}-html`} className="text-xl font-bold">
                {s.htmlHeading}
              </h2>
              <button type="button" onClick={copyHtml} className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:border-accent">
                {copied ? s.copied : s.copy}
              </button>
            </div>
            <p className="text-sm text-muted">{s.htmlHint}</p>
            <pre className="overflow-x-auto rounded-xl border border-border bg-surface p-3 text-xs">
              <code>{result.html}</code>
            </pre>
            <details className="text-sm">
              <summary className="cursor-pointer text-muted hover:text-accent">{s.manifestPreview}</summary>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-border bg-surface p-3 text-xs">
                <code>{result.manifest}</code>
              </pre>
            </details>
            <span role="status" className="sr-only">
              {copied ? s.copied : ""}
            </span>
          </section>
        </>
      )}
    </div>
  );
}
