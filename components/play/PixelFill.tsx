"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { PIXEL_QUESTIONS, PIXEL_SCALE, pixelEmoji } from "@/lib/play/pixelFill";
import { SCHEDULE_DAYS, fetchDay, type DayData } from "@/lib/play/schedule";
import { getResult, loadProgress, safeJson, saveProgress, saveResult } from "@/lib/play/storage";
import { cn } from "@/lib/utils";
import { GameStatusBar, ResultPanel, shareText } from "./shared";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

/** 고른 보기 번호들 (문제 순서대로) */
const isAnswers = (v: unknown): v is number[] => Array.isArray(v) && v.length <= PIXEL_QUESTIONS && v.every((x) => Number.isInteger(x) && x >= 0 && x < 4);
const isState = (v: unknown): v is { answers: number[] } => !!v && isAnswers((v as { answers: unknown }).answers);

function Sprite({ tile, fill }: { tile: DayData["tiles"][number]; fill: string | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const src = document.createElement("canvas");
      src.width = tile.size;
      src.height = tile.size;
      const sctx = src.getContext("2d", { willReadFrequently: true });
      const out = ref.current?.getContext("2d");
      if (!sctx || !out) return;
      sctx.drawImage(img, 0, 0);
      const { data } = sctx.getImageData(0, 0, tile.size, tile.size);
      const hidden = tile.palette[tile.color].toLowerCase();
      const S = PIXEL_SCALE;
      out.clearRect(0, 0, tile.size * S, tile.size * S);
      for (let y = 0; y < tile.size; y++)
        for (let x = 0; x < tile.size; x++) {
          const i = (y * tile.size + x) * 4;
          if (data[i + 3] === 0) continue;
          const hex = "#" + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
          if (hex === hidden) {
            if (fill) {
              out.fillStyle = fill;
              out.fillRect(x * S, y * S, S, S);
            } else {
              for (let k = 0; k < 4; k++) {
                out.fillStyle = (k + (k >> 1)) % 2 ? "#9ca3af" : "#e5e7eb";
                out.fillRect(x * S + (k % 2) * (S / 2), y * S + (k >> 1) * (S / 2), S / 2, S / 2);
              }
            }
          } else {
            out.fillStyle = hex;
            out.fillRect(x * S, y * S, S, S);
          }
        }
    };
    img.src = tile.file;
    return () => {
      cancelled = true;
    };
  }, [tile, fill]);
  return <canvas ref={ref} width={tile.size * PIXEL_SCALE} height={tile.size * PIXEL_SCALE} className="mx-auto block h-auto w-48 [image-rendering:pixelated] sm:w-56" />;
}

export default function PixelFill({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [practiceSeed, setPracticeSeed] = useState<number | null>(null);
  const [day, setDay] = useState<DayData | null>(null);
  const [failed, setFailed] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [reveal, setReveal] = useState(false);
  const practice = practiceSeed !== null || !!daily?.preview;

  useEffect(() => {
    if (!daily) return;
    const n = practiceSeed !== null || daily.preview ? ((practiceSeed ?? daily.previewSeed) % SCHEDULE_DAYS) + 1 : daily.n;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 문제를 불러오기 전 상태 초기화
    setFailed(false);
    fetchDay(n).then((d) => {
      if (!alive) return;
      if (!d) {
        setDay(null);
        return setFailed(true);
      }
      setDay(d);
      setReveal(false);
      if (practiceSeed !== null || daily.preview) return setAnswers([]);
      const saved = safeJson(getResult("pixel-fill", daily.n)?.detail, isAnswers);
      const prog = loadProgress<unknown>("pixel-fill", daily.n);
      setAnswers(saved ?? (isState(prog) ? prog.answers : []));
    });
    return () => {
      alive = false;
    };
  }, [daily, practiceSeed]);

  if (!daily || (!day && !failed)) return <p className="text-muted">{s.loading}</p>;
  if (!day) return <p className="text-muted">{s.photoLoadFailed}</p>;

  const right = (q: number, a: number) => day.tiles[q].choices[a] === day.tiles[q].palette[day.tiles[q].color];
  const done = answers.length >= PIXEL_QUESTIONS && !reveal;
  const q = reveal ? answers.length - 1 : Math.min(answers.length, PIXEL_QUESTIONS - 1);
  const tile = day.tiles[q];
  const correctCount = answers.filter((a, i) => right(i, a)).length;
  const answerIndex = tile.choices.indexOf(tile.palette[tile.color]);

  function choose(i: number) {
    if (!daily || reveal || done) return;
    const next = [...answers, i];
    setAnswers(next);
    const last = next.length >= PIXEL_QUESTIONS;
    setReveal(!last);
    if (practice) return;
    if (last) saveResult("pixel-fill", daily.n, { score: next.filter((a, k) => right(k, a)).length, detail: JSON.stringify(next), finishedAt: new Date().toISOString() });
    else saveProgress("pixel-fill", daily.n, { answers: next });
  }

  const picked = reveal ? answers[answers.length - 1] : null;
  return (
    <section
      data-game-root="pixel-fill"
      data-ready="1"
      data-n={daily.n}
      data-q={answers.length}
      data-answer-index={answerIndex}
      data-finished={done ? "1" : "0"}
      data-practice={practice ? "1" : "0"}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
      <GameStatusBar lang={lang} n={daily.n} practice={practice} preview={daily.preview}>
        <span className="text-muted">
          {s.questionN(q + 1, PIXEL_QUESTIONS)}
          {answers.length > 0 && ` · ${answers.map((a, i) => pixelEmoji(right(i, a))).join("")}`}
        </span>
      </GameStatusBar>

      {!done && (
        <>
          <div className="rounded-xl bg-[#d1d5db] p-4 dark:bg-[#374151]">
            <Sprite tile={tile} fill={reveal ? tile.palette[tile.color] : null} />
          </div>
          <p className="mt-3 text-sm text-muted">{s.pickMissing}</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {tile.choices.map((c, i) => (
              <button
                key={i}
                type="button"
                data-choice={i}
                disabled={reveal}
                onClick={() => choose(i)}
                aria-label={`${s.choice(i + 1)}${reveal && i === answerIndex ? ` (${s.correct})` : ""}`}
                className={cn(
                  "h-14 rounded-lg border-2 transition-transform hover:scale-105 disabled:hover:scale-100",
                  reveal && i === answerIndex ? "border-green-600 ring-2 ring-green-600" : reveal && i === picked ? "border-red-500 ring-2 ring-red-500" : "border-border",
                )}
                style={{ background: c }}
              />
            ))}
          </div>
          {reveal && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="font-bold">{picked === answerIndex ? s.correct : s.wrong}</p>
              <button type="button" data-action="next" onClick={() => setReveal(false)} className="rounded-lg bg-accent px-4 py-2 font-bold !text-on-accent hover:bg-accent-hover">
                {s.nextQuestion} →
              </button>
            </div>
          )}
        </>
      )}
      <p data-pixel-credit className="mt-3 text-xs text-muted">
        {s.pixelCredit}
      </p>

      {done && (
        <ResultPanel
          lang={lang}
          slug="pixel-fill"
          n={daily.n}
          practice={practice}
          title={s.correctOf(correctCount, PIXEL_QUESTIONS)}
          share={shareText(lang, "pixel-fill", daily.n, s.correctOf(correctCount, PIXEL_QUESTIONS), [answers.map((a, i) => pixelEmoji(right(i, a))).join("")])}
          onPractice={() => setPracticeSeed(Date.now() >>> 0)}
          onBack={daily.preview ? undefined : () => setPracticeSeed(null)}
        />
      )}
    </section>
  );
}
