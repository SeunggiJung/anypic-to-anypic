"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { colorMixEmoji, colorMixScore } from "@/lib/play/colorMix";
import { deltaE2000, hexToRgb, rgbToHex } from "@/lib/play/color";
import { PHOTO_TARGETS, meanAt } from "@/lib/play/photoColor";
import { SCHEDULE_DAYS, fetchDay, type DayData } from "@/lib/play/schedule";
import { getResult, loadProgress, safeJson, saveProgress, saveResult } from "@/lib/play/storage";
import { GameStatusBar, ResultPanel, shareText } from "./shared";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

interface Tap {
  x: number;
  y: number;
  hex: string;
  score: number;
}
const isTaps = (v: unknown): v is Tap[] =>
  Array.isArray(v) &&
  v.length <= PHOTO_TARGETS &&
  v.every((t) => t && Number.isFinite(t.x) && Number.isFinite(t.y) && typeof t.hex === "string" && Number.isFinite(t.score));
const isState = (v: unknown): v is { taps: Tap[] } => !!v && isTaps((v as { taps: unknown }).taps);

export default function PhotoColor({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [practiceSeed, setPracticeSeed] = useState<number | null>(null);
  const [day, setDay] = useState<DayData | null>(null);
  const [failed, setFailed] = useState(false);
  const [taps, setTaps] = useState<Tap[]>([]);
  const pixels = useRef<ImageData | null>(null);
  const [pxReady, setPxReady] = useState(false);
  const practice = practiceSeed !== null || !!daily?.preview;

  useEffect(() => {
    if (!daily) return;
    const n = practiceSeed !== null || daily.preview ? ((practiceSeed ?? daily.previewSeed) % SCHEDULE_DAYS) + 1 : daily.n;
    let alive = true;
    pixels.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 문제를 불러오는 동안은 누를 수 없다
    setPxReady(false);
    setFailed(false);
    fetchDay(n).then((d) => {
      if (!alive) return;
      if (!d) {
        setDay(null);
        return setFailed(true);
      }
      setDay(d);
      if (practiceSeed !== null || daily.preview) return setTaps([]);
      const saved = safeJson(getResult("photo-color", daily.n)?.detail, isTaps);
      const prog = loadProgress<unknown>("photo-color", daily.n);
      setTaps(saved ?? (isState(prog) ? prog.taps : []));
    });
    return () => {
      alive = false;
    };
  }, [daily, practiceSeed]);

  if (!daily || (!day && !failed)) return <p className="text-muted">{s.loading}</p>;
  if (!day) return <p className="text-muted">{s.photoLoadFailed}</p>;

  const p = day.photo;
  const step = taps.length;
  const done = step >= PHOTO_TARGETS;
  const total = taps.reduce((a, t) => a + t.score, 0);

  function onLoad(img: HTMLImageElement) {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    pixels.current = ctx.getImageData(0, 0, c.width, c.height);
    setPxReady(true);
  }

  function onTap(e: React.MouseEvent<HTMLImageElement>) {
    if (!daily || done || !pixels.current) return;
    const img = e.currentTarget;
    const rect = img.getBoundingClientRect();
    const x = Math.min(img.naturalWidth - 1, Math.max(0, Math.floor(((e.clientX - rect.left) * img.naturalWidth) / rect.width)));
    const y = Math.min(img.naturalHeight - 1, Math.max(0, Math.floor(((e.clientY - rect.top) * img.naturalHeight) / rect.height)));
    const px = pixels.current;
    const c = meanAt(px.data, px.width, px.height, x, y);
    const score = colorMixScore(deltaE2000(c, hexToRgb(p.targets[step].hex)));
    const next = [...taps, { x, y, hex: rgbToHex(c), score }];
    setTaps(next);
    if (practice) return;
    if (next.length >= PHOTO_TARGETS)
      saveResult("photo-color", daily.n, { score: next.reduce((a, t) => a + t.score, 0), detail: JSON.stringify(next), finishedAt: new Date().toISOString() });
    else saveProgress("photo-color", daily.n, { taps: next });
  }

  const pct = (v: number, max: number) => `${(100 * (v + 0.5)) / max}%`;
  return (
    <section
      data-game-root="photo-color"
      data-ready="1"
      data-n={daily.n}
      data-step={step}
      data-pixels={pxReady ? "1" : "0"}
      data-total={total}
      data-targets={p.targets.map((t) => `${t.x},${t.y}`).join(";")}
      data-finished={done ? "1" : "0"}
      data-practice={practice ? "1" : "0"}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
      <GameStatusBar lang={lang} n={daily.n} practice={practice} preview={daily.preview}>
        <span className="text-muted">{done ? s.total(total, 300) : s.findThis(step + 1, PHOTO_TARGETS)}</span>
      </GameStatusBar>

      <div className="mb-3 flex items-center gap-3">
        {p.targets.map((t, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span
              className={`block h-12 w-12 rounded-lg border-2 sm:h-14 sm:w-14 ${i === step && !done ? "border-[var(--color-text)] ring-2 ring-accent" : "border-border"}`}
              style={{ background: t.hex }}
              aria-label={`${s.findThis(i + 1, PHOTO_TARGETS)} ${i === step && !done ? `(${s.selected})` : ""}`}
              role="img"
            />
            <span className="text-xs text-muted">{taps[i] ? s.score(taps[i].score) : " "}</span>
          </div>
        ))}
        {!done && <p className="text-sm text-muted">{s.tapPhoto}</p>}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border">
        {/* eslint-disable-next-line @next/next/no-img-element -- 픽셀을 읽어야 해서 원본 크기 그대로 쓴다 */}
        <img
          key={`${p.file}:${day.n}:${practiceSeed ?? "daily"}`}
          data-photo
          src={p.file}
          width={p.width}
          height={p.height}
          alt={p.title}
          onLoad={(e) => onLoad(e.currentTarget)}
          onClick={onTap}
          className={`block h-auto w-full select-none ${done ? "" : pxReady ? "cursor-crosshair" : "cursor-wait opacity-80"}`}
          draggable={false}
        />
        {taps.map((t, i) => (
          <span
            key={`tap-${i}`}
            className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow"
            style={{ left: pct(t.x, p.width), top: pct(t.y, p.height), background: t.hex }}
            aria-hidden="true"
          />
        ))}
        {done &&
          p.targets.map((t, i) => (
            <span
              key={`ans-${i}`}
              className="pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-white text-xs font-bold text-white"
              style={{ left: pct(t.x, p.width), top: pct(t.y, p.height), textShadow: "0 0 3px #000" }}
              aria-hidden="true"
            >
              {i + 1}
            </span>
          ))}
      </div>
      <p data-photo-credit className="mt-2 text-xs text-muted">
        {s.photoCredit}:{" "}
        <a href={p.landing} target="_blank" rel="noopener noreferrer" className="underline">
          {p.title}
        </a>{" "}
        · {p.creator} · CC0
      </p>

      {done && (
        <ResultPanel
          lang={lang}
          slug="photo-color"
          n={daily.n}
          practice={practice}
          title={s.total(total, 300)}
          share={shareText(lang, "photo-color", daily.n, s.total(total, 300), [taps.map((t) => colorMixEmoji(t.score)).join("")])}
          onPractice={() => setPracticeSeed(Date.now() >>> 0)}
          onBack={daily.preview ? undefined : () => setPracticeSeed(null)}
        />
      )}
    </section>
  );
}
