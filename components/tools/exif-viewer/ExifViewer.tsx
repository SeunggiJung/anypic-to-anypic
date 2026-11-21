"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import { downloadBlob, zipBlobs } from "@/lib/download";
import { localePath, type Locale } from "@/lib/i18n";
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB } from "@/lib/site";
import {
  canStrip,
  describeTiff,
  orientationOf,
  readMetadata,
  sameImageData,
  stripMetadata,
  StripError,
  type Field,
  type FieldGroups,
  type MetaBlock,
  type MetadataReport,
} from "@/lib/tools/exif-viewer";
import { baseName, cn, extOf, formatBytes } from "@/lib/utils";
import { STRINGS, type ExifStrings, type StripChoice } from "./strings";

interface Done {
  ok: true;
  blob: Blob;
  name: string;
  removed: MetaBlock[];
  /** 다시 읽었을 때 남아 있는 지우기 대상 블록 */
  leftover: MetaBlock[];
  /** 다시 읽었을 때 남은 회전 방향 (방향만 담은 EXIF일 때) */
  orientation: number | null;
  same: boolean;
  reencoded: boolean;
}

interface Failed {
  ok: false;
  error: string;
}

interface Item {
  id: number;
  file: File;
  bytes: Uint8Array | null;
  report: MetadataReport | null;
  groups: FieldGroups | null;
  error?: string;
  result?: Done | Failed;
}

const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic" } as const;
const GROUP_ORDER = ["location", "camera", "capture", "image", "other"] as const;

/** 회전을 픽셀에 반영해 JPG로 다시 저장 (브라우저가 EXIF 방향을 적용해 디코딩한다) */
async function reencodeJpeg(file: Blob): Promise<Uint8Array> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const canvas = document.createElement("canvas");
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("encode");
  return new Uint8Array(await blob.arrayBuffer());
}

/** 다시 읽은 파일에 남은 것: 방향 하나만 든 EXIF는 "방향만"으로 따로 센다 */
function verify(out: Uint8Array): { leftover: MetaBlock[]; orientation: number | null } {
  const again = readMetadata(out);
  if (!again) return { leftover: [], orientation: null };
  const t = again.tiff;
  const orientationOnly =
    !!t && t.ifd0.size === 1 && t.exif.size === 0 && t.gps.size === 0 && t.ifd1.size === 0 && orientationOf(again) !== null;
  const exifCount = again.blocks.filter((b) => b.kind === "exif").length;
  const leftover = again.blocks.filter((b) => b.removable && !(orientationOnly && b.kind === "exif" && exifCount === 1));
  return { leftover, orientation: orientationOnly ? orientationOf(again) : null };
}

function fieldText(s: ExifStrings, f: Field): string {
  if (f.id === "Orientation" && f.raw !== undefined) return `${f.raw} · ${s.orientation[f.raw] ?? "?"}`;
  if (f.id === "Flash" && f.raw !== undefined) return s.flash(f.raw);
  if (f.id === "MakerNote" && f.raw !== undefined) return s.bytes(formatBytes(f.raw));
  if (f.id === "Thumbnail" && f.raw !== undefined) return s.thumbnailBytes(formatBytes(f.raw));
  return f.value;
}

export default function ExifViewer({ lang }: { lang: Locale }) {
  const s = STRINGS[lang];
  const [items, setItems] = useState<Item[]>([]);
  const [choice, setChoice] = useState<StripChoice>("keepOrientation");
  const [busy, setBusy] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [status, setStatus] = useState("");
  const nextId = useRef(1);
  const rootRef = useRef<HTMLDivElement>(null);

  const addFiles = useCallback(
    async (files: File[]) => {
      setStatus(s.reading);
      const added = await Promise.all(
        files.map(async (file): Promise<Item> => {
          const base: Item = { id: nextId.current++, file, bytes: null, report: null, groups: null };
          if (file.size === 0) return { ...base, error: s.empty };
          if (file.size > MAX_FILE_SIZE) return { ...base, error: s.tooLarge(MAX_FILE_SIZE_MB) };
          const bytes = new Uint8Array(await file.arrayBuffer());
          const report = readMetadata(bytes);
          if (!report) return { ...base, error: s.unsupported };
          return { ...base, bytes, report, groups: describeTiff(report.tiff) };
        }),
      );
      // 새 파일을 넣으면 이전 결과는 다시 만들도록 비운다
      setItems((prev) => [...prev.map((i) => ({ ...i, result: undefined })), ...added]);
      setStatus(s.added(added.filter((i) => i.report).length));
    },
    [s],
  );

  function removeItem(id: number) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setStatus(s.removedFile);
    rootRef.current?.focus({ preventScroll: true });
  }

  function clearAll() {
    setItems([]);
    setStatus(s.cleared);
    rootRef.current?.focus({ preventScroll: true });
  }

  const strippable = items.filter((i) => i.report && canStrip(i.report.format));
  const rotated = strippable.filter((i) => orientationOf(i.report!) !== null).length;
  const results = items.filter((i) => i.result?.ok) as Array<Item & { result: Done }>;

  async function stripAll() {
    if (busy || strippable.length === 0) return;
    setBusy(true);
    setStatus(s.stripping);
    let ok = 0;
    let fail = 0;
    const updates = new Map<number, Done | Failed>();
    for (const item of strippable) {
      const report = item.report!;
      try {
        let out: Uint8Array;
        let removed: MetaBlock[];
        let reencoded = false;
        if (choice === "reencode" && report.format === "jpg" && orientationOf(report) !== null) {
          try {
            out = await reencodeJpeg(item.file);
          } catch {
            throw new Error("reencode");
          }
          removed = report.blocks.filter((b) => b.removable);
          reencoded = true;
        } else {
          // "다시 저장"을 골라도 JPG가 아닌 파일은 무손실로 지우고 회전 방향만 남긴다
          const r = stripMetadata(item.bytes!, choice === "all" ? "all" : "keepOrientation");
          out = r.bytes;
          removed = r.removed;
        }
        const check = verify(out);
        const ext = extOf(item.file.name) || report.format;
        updates.set(item.id, {
          ok: true,
          blob: new Blob([out as BlobPart], { type: MIME[report.format] }),
          name: `${baseName(item.file.name)}-noexif.${ext}`,
          removed,
          leftover: check.leftover,
          orientation: check.orientation,
          same: !reencoded && sameImageData(item.bytes!, out),
          reencoded,
        });
        ok++;
      } catch (err) {
        fail++;
        const error =
          err instanceof StripError
            ? err.code === "damaged"
              ? s.failDamaged
              : s.failUnsupported
            : err instanceof Error && err.message === "reencode"
              ? s.failReencode
              : s.failUnsupported;
        updates.set(item.id, { ok: false, error });
      }
    }
    setItems((prev) => prev.map((i) => (updates.has(i.id) ? { ...i, result: updates.get(i.id) } : i)));
    setBusy(false);
    setStatus(s.done(ok, fail));
  }

  async function downloadZip() {
    if (zipping) return;
    setZipping(true);
    setStatus(s.zipping);
    try {
      const zip = await zipBlobs(results.map((i) => ({ name: i.result.name, blob: i.result.blob })));
      downloadBlob(zip, lang === "ko" ? "사진정보-제거.zip" : "metadata-removed.zip");
      setStatus("");
    } finally {
      setZipping(false);
    }
  }

  return (
    <div ref={rootRef} tabIndex={-1} className="space-y-6 outline-none">
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>

      <Dropzone onFiles={addFiles} compact={items.length > 0} />

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-success" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        <span>{s.privacy}</span>
      </p>

      {items.length > 0 && (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearAll}
              className="text-sm text-muted underline-offset-2 hover:text-danger hover:underline"
            >
              {s.clearAll}
            </button>
          </div>

          <ul className="space-y-5">
            {items.map((item) => (
              <li key={item.id}>
                <FileCard item={item} s={s} lang={lang} onRemove={() => removeItem(item.id)} />
              </li>
            ))}
          </ul>

          {strippable.length > 0 && (
            <section aria-labelledby="exif-strip-heading" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <fieldset>
                <legend id="exif-strip-heading" className="mb-3 text-lg font-bold">
                  {s.optionsLegend}
                </legend>
                <div className="space-y-3">
                  {(["keepOrientation", "all", "reencode"] as const).map((key) => (
                    <label
                      key={key}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-xl border p-3",
                        choice === key ? "border-accent bg-accent-soft" : "border-border",
                      )}
                    >
                      <input
                        type="radio"
                        name="exif-strip-mode"
                        value={key}
                        checked={choice === key}
                        onChange={() => setChoice(key)}
                        aria-describedby={`exif-mode-${key}-help`}
                        className="mt-1 accent-[var(--accent)]"
                      />
                      <span>
                        <span className="font-semibold">{s.options[key].label}</span>
                        <span id={`exif-mode-${key}-help`} className="mt-0.5 block text-sm text-muted">
                          {s.options[key].help}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {rotated > 0 && choice === "all" && <p className="mt-3 text-sm text-warning">{s.orientationWarn(rotated)}</p>}
              <button
                type="button"
                onClick={() => void stripAll()}
                aria-disabled={busy}
                className="mt-4 w-full rounded-xl bg-accent px-6 py-3.5 text-lg font-bold text-on-accent transition-colors hover:bg-accent-hover aria-disabled:cursor-default aria-disabled:opacity-70 sm:w-auto sm:min-w-56"
              >
                {busy ? s.stripping : s.stripButton(strippable.length)}
              </button>
            </section>
          )}

          {results.length > 1 && (
            <button
              type="button"
              onClick={() => void downloadZip()}
              aria-disabled={zipping}
              className="w-full rounded-xl border border-accent px-6 py-3 font-bold text-accent hover:bg-accent-soft aria-disabled:opacity-70 sm:w-auto"
            >
              {zipping ? s.zipping : s.zip(results.length)}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function FileCard({ item, s, lang, onRemove }: { item: Item; s: ExifStrings; lang: Locale; onRemove: () => void }) {
  const { report, groups } = item;
  const headingId = `exif-file-${item.id}`;
  const hasExif = !!groups && groups.tagCount > 0;

  return (
    <article aria-labelledby={headingId} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="truncate text-lg font-bold" title={item.file.name}>
            {item.file.name}
          </h2>
          <p className="text-sm text-muted">
            {report ? `${report.format.toUpperCase()} · ` : ""}
            {formatBytes(item.file.size)}
            {hasExif ? ` · ${s.tagCount(groups!.tagCount)}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={s.remove(item.file.name)}
          className="shrink-0 rounded-md p-1.5 text-muted hover:bg-accent-soft hover:text-danger"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      {item.error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {item.error}
        </p>
      )}

      {report && (
        <div className="mt-4 space-y-4">
          {report.damaged && <p className="text-sm text-warning">{s.damaged}</p>}

          {groups?.gps && (
            <div role="note" className="rounded-xl border-2 border-danger bg-danger/10 p-4">
              <p className="flex items-center gap-2 font-bold text-danger">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {s.gpsTitle}
              </p>
              <p className="mt-1 text-sm">{s.gpsBody}</p>
              <p className="mt-2 font-mono text-sm">
                {groups.gps.lat.toFixed(6)}, {groups.gps.lon.toFixed(6)}
              </p>
            </div>
          )}

          {!hasExif && (
            <p className="text-sm">
              <strong>{s.noExif}</strong> <span className="text-muted">{s.noExifDetail}</span>
            </p>
          )}

          {hasExif && (
            <div className="grid gap-4 sm:grid-cols-2">
              {GROUP_ORDER.map((g) => {
                const fields = groups![g];
                if (fields.length === 0) return null;
                return (
                  <table key={g} className={cn("w-full text-sm", g === "location" && "sm:col-span-2")}>
                    <caption className={cn("mb-1 text-left font-bold", g === "location" && "text-danger")}>
                      {s.groups[g]}
                    </caption>
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">{s.colItem}</th>
                        <th scope="col">{s.colValue}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fields.map((f) => (
                        <tr key={f.id} className="border-t border-border align-top">
                          <th scope="row" className="w-2/5 py-1.5 pr-3 text-left font-normal text-muted">
                            {s.fields[f.id]}
                          </th>
                          <td className="py-1.5 break-words">{fieldText(s, f)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                );
              })}
            </div>
          )}

          {report.blocks.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold">{s.blocksTitle}</summary>
              <table className="mt-2 w-full">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="py-1 pr-3 font-normal">{s.colBlock}</th>
                    <th scope="col" className="py-1 pr-3 font-normal">{s.colSize}</th>
                    <th scope="col" className="py-1 font-normal">{s.colAction}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.blocks.map((b, i) => (
                    <tr key={i} className="border-t border-border">
                      <th scope="row" className="py-1 pr-3 text-left font-normal">
                        {s.blocks[b.kind]}
                        {b.detail && <span className="text-muted"> · {b.detail}</span>}
                      </th>
                      <td className="py-1 pr-3 tabular-nums">{formatBytes(b.bytes)}</td>
                      <td className="py-1">{report.format === "heic" ? "—" : b.removable ? s.willRemove : s.willKeep}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}

          {!canStrip(report.format) && (
            <div className="rounded-xl border border-border p-3 text-sm">
              <p>{s.heicNote}</p>
              <Link href={localePath(lang, "/heic-to-jpg/")} className="mt-2 inline-block font-semibold text-accent underline underline-offset-2">
                {s.heicLink}
              </Link>
            </div>
          )}

          {item.result && <ResultBox result={item.result} original={item.file.size} s={s} />}
        </div>
      )}
    </article>
  );
}

function ResultBox({ result, original, s }: { result: Done | Failed; original: number; s: ExifStrings }) {
  if (!result.ok) {
    return (
      <p role="alert" className="rounded-xl border border-danger p-3 text-sm text-danger">
        {result.error}
      </p>
    );
  }
  const clean = result.leftover.length === 0;
  const remaining = !clean
    ? s.remainingSome(Array.from(new Set(result.leftover.map((b) => s.blocks[b.kind]))).join(", "))
    : result.orientation
      ? s.remainingOrientation(result.orientation)
      : s.remainingNone;

  return (
    <section className="rounded-xl border-2 border-success p-4 text-sm">
      <h3 className="mb-2 font-bold">{s.resultTitle}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">{s.remaining}</dt>
        <dd className={cn("font-bold", clean ? "text-success" : "text-danger")}>{remaining}</dd>
        <dt className="text-muted">{s.imageData}</dt>
        <dd>{result.reencoded ? s.imageReencoded : result.same ? s.imageSame : s.imageDiff}</dd>
        <dt className="text-muted">{s.size}</dt>
        <dd className="tabular-nums">
          {formatBytes(original)} → {formatBytes(result.blob.size)} ({original - result.blob.size >= 0 ? "−" : "+"}
          {Math.abs(original - result.blob.size).toLocaleString()} B)
        </dd>
        {result.removed.length > 0 && (
          <>
            <dt className="text-muted">{s.removedBlocks}</dt>
            <dd>{Array.from(new Set(result.removed.map((b) => s.blocks[b.kind]))).join(", ")}</dd>
          </>
        )}
      </dl>
      <button
        type="button"
        onClick={() => downloadBlob(result.blob, result.name)}
        aria-label={s.downloadAria(result.name)}
        className="mt-3 rounded-lg bg-accent px-4 py-2 font-bold text-on-accent hover:bg-accent-hover"
      >
        {s.download}
      </button>
    </section>
  );
}
