"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Dropzone from "@/components/Dropzone";
import NumberField from "@/components/NumberField";
import { downloadBlob, zipBlobs } from "@/lib/download";
import type { Locale } from "@/lib/i18n";
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB } from "@/lib/site";
import { KB, compressToTarget, fitLongEdge, kbToBytes } from "@/lib/tools/compress-to-size/search";
import { baseName, cn } from "@/lib/utils";
import { type OutFormat, ToolError, canvasEncoder, loadImage } from "./browserEncode";
import { getCompressStrings, type CompressStrings } from "./strings";

const PRESETS = [100, 200, 500, 1000] as const;
type Preset = (typeof PRESETS)[number] | "custom";

interface Settings {
  targetKB: number;
  format: OutFormat;
  /** 긴 변 최대 px. null이면 제한 없음 */
  maxLongEdge: number | null;
}

interface Result {
  blob: Blob;
  url: string;
  name: string;
  quality: number;
  width: number;
  height: number;
  srcWidth: number;
  srcHeight: number;
  met: boolean;
  targetKB: number;
}

interface Item {
  id: number;
  file: File;
  /** 다시 맞추기를 하면 올라간다. 늦게 끝난 이전 작업의 결과는 버린다 */
  gen: number;
  status: "queued" | "working" | "done" | "error";
  result?: Result;
  error?: string;
}

interface Job {
  id: number;
  gen: number;
  file: File;
  settings: Settings;
}

function formatKB(bytes: number, lang: Locale): string {
  const v = (bytes / KB).toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  return lang === "ko" ? `${v}KB` : `${v} KB`;
}

function errorText(s: CompressStrings, e: unknown, format: OutFormat): string {
  if (e instanceof ToolError) {
    if (e.code === "unknownFormat") return s.errors.unknownFormat;
    if (e.code === "encode") return s.errors.encode(format === "jpg" ? "JPG" : "WebP");
  }
  return s.errors.decode;
}

async function runJob(job: Job, s: CompressStrings): Promise<Pick<Item, "status" | "result" | "error">> {
  const { file, settings } = job;
  if (file.size > MAX_FILE_SIZE) return { status: "error", error: s.errors.tooLarge(MAX_FILE_SIZE_MB) };
  let bitmap: ImageBitmap | null = null;
  let dispose = () => {};
  try {
    bitmap = await loadImage(file);
    const start = fitLongEdge(bitmap.width, bitmap.height, settings.maxLongEdge);
    const enc = canvasEncoder(bitmap, settings.format);
    dispose = enc.dispose;
    const r = await compressToTarget(start.width, start.height, enc.encode, { targetBytes: kbToBytes(settings.targetKB) });
    const ext = settings.format === "jpg" ? "jpg" : "webp";
    return {
      status: "done",
      result: {
        blob: r.output.blob,
        url: "",
        name: `${baseName(file.name)}-${settings.targetKB}kb.${ext}`,
        quality: Math.round(r.quality * 100),
        width: r.width,
        height: r.height,
        srcWidth: bitmap.width,
        srcHeight: bitmap.height,
        met: r.met,
        targetKB: settings.targetKB,
      },
    };
  } catch (e) {
    return { status: "error", error: errorText(s, e, settings.format) };
  } finally {
    dispose();
    bitmap?.close();
  }
}

export default function CompressToSize({ lang }: { lang: Locale }) {
  const s = getCompressStrings(lang);
  const uid = useId();

  const [preset, setPreset] = useState<Preset>(200);
  const [customKB, setCustomKB] = useState(300);
  const [format, setFormat] = useState<OutFormat>("jpg");
  const [limitOn, setLimitOn] = useState(false);
  const [limitPx, setLimitPx] = useState(1600);
  const [items, setItems] = useState<Item[]>([]);
  const [zipping, setZipping] = useState(false);

  const nextId = useRef(1);
  const queue = useRef<Job[]>([]);
  const running = useRef(false);
  /** 목록에 살아 있는 항목의 id → gen. 늦게 끝난 작업이 지워졌거나 다시 맞춘 항목을 덮어쓰지 않게 확인한다 */
  const live = useRef(new Map<number, number>());
  /** 만든 미리보기 URL. 페이지를 떠날 때 모두 해제한다 */
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const settings: Settings = {
    targetKB: preset === "custom" ? customKB : preset,
    format,
    maxLongEdge: limitOn ? limitPx : null,
  };

  function revoke(item: Item) {
    if (!item.result) return;
    URL.revokeObjectURL(item.result.url);
    urls.current.delete(item.result.url);
  }

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (queue.current.length) {
        const job = queue.current.shift()!;
        const isCurrent = () => live.current.get(job.id) === job.gen;
        if (!isCurrent()) continue;
        setItems((prev) => prev.map((i) => (i.id === job.id && i.gen === job.gen ? { ...i, status: "working" } : i)));
        const patch = await runJob(job, s);
        // 처리하는 동안 목록에서 빠졌거나 다시 맞추기로 바뀌었으면 버린다
        if (!isCurrent()) continue;
        if (patch.result) {
          patch.result.url = URL.createObjectURL(patch.result.blob);
          urls.current.add(patch.result.url);
        }
        setItems((prev) => prev.map((i) => (i.id === job.id && i.gen === job.gen ? { ...i, ...patch } : i)));
      }
    } finally {
      running.current = false;
    }
  }, [s]);

  function enqueue(jobs: Job[]) {
    for (const j of jobs) live.current.set(j.id, j.gen);
    queue.current.push(...jobs);
    void pump();
  }

  function addFiles(files: File[]) {
    const added: Item[] = files.map((file) => ({ id: nextId.current++, file, gen: 0, status: "queued" }));
    setItems((prev) => [...prev, ...added]);
    enqueue(added.map((i) => ({ id: i.id, gen: i.gen, file: i.file, settings })));
  }

  function rerunAll() {
    items.forEach(revoke);
    const next = items.map((i) => ({ id: i.id, file: i.file, gen: i.gen + 1, status: "queued" as const }));
    queue.current = [];
    setItems(next);
    enqueue(next.map((i) => ({ id: i.id, gen: i.gen, file: i.file, settings })));
  }

  function remove(id: number) {
    const it = items.find((i) => i.id === id);
    if (it) revoke(it);
    live.current.delete(id);
    queue.current = queue.current.filter((j) => j.id !== id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function clearAll() {
    items.forEach(revoke);
    live.current.clear();
    queue.current = [];
    setItems([]);
  }

  async function downloadZip() {
    const done = items.filter((i) => i.result);
    if (!done.length) return;
    setZipping(true);
    try {
      const zip = await zipBlobs(done.map((i) => ({ name: i.result!.name, blob: i.result!.blob })));
      downloadBlob(zip, lang === "ko" ? "목표용량-결과.zip" : "compressed-to-size.zip");
    } finally {
      setZipping(false);
    }
  }

  const done = items.filter((i) => i.status === "done");
  const missed = done.filter((i) => i.result && !i.result.met).length;
  const finished = items.filter((i) => i.status === "done" || i.status === "error").length;
  const pill =
    "flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";

  return (
    <div className="space-y-6">
      <section aria-labelledby={`${uid}-settings`} className="rounded-xl border border-border bg-surface p-4">
        <h2 id={`${uid}-settings`} className="mb-3 font-bold">
          {s.settingsHeading}
        </h2>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{s.targetLegend}</legend>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((kb) => (
              <label key={kb} className={pill}>
                <input
                  type="radio"
                  name={`${uid}-target`}
                  className="h-4 w-4 accent-[var(--accent)]"
                  checked={preset === kb}
                  onChange={() => setPreset(kb)}
                />
                {kb >= 1000 ? (lang === "ko" ? `${kb / 1000}MB` : `${kb / 1000} MB`) : lang === "ko" ? `${kb}KB` : `${kb} KB`}
              </label>
            ))}
            <label className={pill}>
              <input
                type="radio"
                name={`${uid}-target`}
                className="h-4 w-4 accent-[var(--accent)]"
                checked={preset === "custom"}
                onChange={() => setPreset("custom")}
              />
              {s.custom}
            </label>
            {preset === "custom" && (
              <span className="flex items-center gap-1.5 text-sm">
                <NumberField
                  value={customKB}
                  min={5}
                  max={50_000}
                  onChange={setCustomKB}
                  label={s.customLabel}
                  className="w-24 rounded-lg border border-border bg-background px-2 py-1.5 text-right tabular-nums"
                />
                <span className="text-muted">KB</span>
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">{s.kbNote}</p>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-medium">{s.formatLegend}</legend>
          <div className="flex flex-wrap gap-2">
            {(["jpg", "webp"] as const).map((f) => (
              <label key={f} className={pill}>
                <input
                  type="radio"
                  name={`${uid}-format`}
                  className="h-4 w-4 accent-[var(--accent)]"
                  checked={format === f}
                  onChange={() => setFormat(f)}
                />
                {f === "jpg" ? "JPG" : "WebP"}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{s.formatHint}</p>
        </fieldset>

        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--accent)]"
                checked={limitOn}
                onChange={(e) => setLimitOn(e.target.checked)}
              />
              {s.limitLabel}
            </label>
            {limitOn && (
              <span className="flex items-center gap-1.5 text-sm">
                <NumberField
                  value={limitPx}
                  min={16}
                  max={16384}
                  onChange={setLimitPx}
                  label={s.limitPxLabel}
                  className="w-24 rounded-lg border border-border bg-background px-2 py-1.5 text-right tabular-nums"
                />
                <span className="text-muted">px</span>
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">{s.limitHint}</p>
        </div>
      </section>

      <Dropzone onFiles={addFiles} compact={items.length > 0} />

      <p role="status" aria-live="polite" className={cn("text-sm font-medium", items.length ? "" : "sr-only")}>
        {items.length ? s.status(finished, items.length, missed) : ""}
      </p>

      {items.length > 0 && (
        <section aria-labelledby={`${uid}-results`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${uid}-results`} className="text-xl font-bold">
              {s.resultsHeading}
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={rerunAll}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-bold hover:border-accent hover:text-accent"
              >
                {s.rerun}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-bold hover:border-accent hover:text-accent"
              >
                {s.clear}
              </button>
              {done.length > 1 && (
                <button
                  type="button"
                  onClick={downloadZip}
                  disabled={zipping}
                  className="rounded-lg bg-accent px-4 py-1.5 text-sm font-bold text-on-accent hover:bg-accent-hover disabled:opacity-60"
                >
                  {zipping ? s.zipping : s.downloadZip(done.length)}
                </button>
              )}
            </div>
          </div>

          <ul className="space-y-3">
            {items.map((item) => (
              <ResultRow key={item.id} item={item} s={s} lang={lang} onRemove={() => remove(item.id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ResultRow({ item, s, lang, onRemove }: { item: Item; s: CompressStrings; lang: Locale; onRemove: () => void }) {
  const r = item.result;
  const n = (v: number) => v.toLocaleString(lang);
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-start">
      <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background sm:w-36">
        {r ? (
          // eslint-disable-next-line @next/next/no-img-element -- 로컬 blob: URL 미리보기
          <img src={r.url} alt={s.preview(item.file.name)} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-xs text-muted">{item.status === "error" ? "—" : item.status === "working" ? s.working : s.queued}</span>
        )}
      </div>

      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium" title={item.file.name}>
          {item.file.name}
        </p>
        {item.status === "error" && <p className="mt-1 text-xs text-danger">{item.error}</p>}
        {(item.status === "queued" || item.status === "working") && (
          <p className="mt-1 text-xs text-muted">{item.status === "working" ? s.working : s.queued}</p>
        )}
        {r && (
          <>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
              <dt className="text-muted">{s.original}</dt>
              <dd className="tabular-nums">
                {formatKB(item.file.size, lang)} <span className="text-muted">({s.bytes(n(item.file.size))})</span>
              </dd>
              <dt className="text-muted">{s.result}</dt>
              <dd className="tabular-nums">
                <strong>{formatKB(r.blob.size, lang)}</strong>{" "}
                <span className="text-muted">({s.bytes(n(r.blob.size))})</span>{" "}
                <span className={cn("ml-1 font-bold", r.met ? "text-success" : "text-warning")}>
                  {r.met ? s.met : s.notMet}
                </span>
              </dd>
              <dt className="text-muted">{s.quality}</dt>
              <dd className="tabular-nums">{r.quality}</dd>
              <dt className="text-muted">{s.dimensions}</dt>
              <dd className="tabular-nums">
                {r.width}×{r.height}
                {(r.width !== r.srcWidth || r.height !== r.srcHeight) && (
                  <span className="text-muted"> · {s.resized(`${r.srcWidth}×${r.srcHeight}`)}</span>
                )}
              </dd>
            </dl>
            {item.file.size <= kbToBytes(r.targetKB) && <p className="mt-1 text-xs text-muted">{s.alreadySmall}</p>}
          </>
        )}
      </div>

      <div className="flex shrink-0 gap-2 sm:flex-col">
        {r && (
          <button
            type="button"
            onClick={() => downloadBlob(r.blob, r.name)}
            className="rounded-lg border border-accent px-3 py-1.5 text-sm font-bold text-accent hover:bg-accent-soft"
          >
            {s.download}
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={s.remove(item.file.name)}
          className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted hover:border-danger hover:text-danger"
        >
          ×
        </button>
      </div>
    </li>
  );
}
