"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { rgbToHex, type RGB } from "@/lib/play/color";
import { mulberry32, seedFor } from "@/lib/play/daily";
import { TILES, gradientEnds, gradientTiles, isSolved, minSwaps, shuffleMiddle } from "@/lib/play/gradientSort";
import { getResult, loadProgress, safeJson, saveProgress, saveResult } from "@/lib/play/storage";
import { cn } from "@/lib/utils";
import { GameStatusBar, ResultPanel, shareText } from "./shared";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

interface State {
  order: number[];
  swaps: number;
  min: number;
  done: boolean;
}

const isState = (v: unknown): v is State => {
  const x = v as State;
  return (
    !!x &&
    Array.isArray(x.order) &&
    x.order.length === TILES &&
    [...x.order].sort((a, b) => a - b).every((t, i) => t === i) &&
    Number.isInteger(x.swaps) &&
    Number.isInteger(x.min)
  );
};

export default function GradientSort({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [practiceSeed, setPracticeSeed] = useState<number | null>(null);
  const [tiles, setTiles] = useState<RGB[] | null>(null);
  const [st, setSt] = useState<State | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState(1);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const practice = practiceSeed !== null || !!daily?.preview;

  useEffect(() => {
    if (!daily) return;
    const rand = mulberry32(practiceSeed ?? (daily.preview ? daily.previewSeed : seedFor("gradient-sort", daily.n)));
    const [a, b] = gradientEnds(rand);
    const order = shuffleMiddle(rand);
    const fresh: State = { order, swaps: 0, min: minSwaps(order), done: false };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 오늘의 문제는 기기 날짜로 정해진다
    setTiles(gradientTiles(a, b));
    setSelected(null);
    if (practiceSeed !== null || daily.preview) {
      setSt(fresh);
      return;
    }
    const saved = safeJson(getResult("gradient-sort", daily.n)?.detail, isState);
    const prog = loadProgress<unknown>("gradient-sort", daily.n);
    if (saved) setSt({ ...saved, done: true });
    else setSt(isState(prog) && !isSolved(prog.order) ? { ...prog, done: false } : fresh);
  }, [daily, practiceSeed]);

  if (!daily || !tiles || !st) return <p className="text-muted">{s.loading}</p>;

  function pick(pos: number) {
    if (!daily || !st || st.done || pos === 0 || pos === TILES - 1) return;
    if (selected === null) return setSelected(pos);
    if (selected === pos) return setSelected(null);
    const order = [...st.order];
    [order[selected], order[pos]] = [order[pos], order[selected]];
    const done = isSolved(order);
    const next = { ...st, order, swaps: st.swaps + 1, done };
    setSt(next);
    setSelected(null);
    if (practice) return;
    if (done) saveResult("gradient-sort", daily.n, { score: next.swaps, detail: JSON.stringify(next), finishedAt: new Date().toISOString() });
    else saveProgress("gradient-sort", daily.n, next);
  }

  function onKey(e: React.KeyboardEvent, pos: number) {
    const move = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (move) {
      e.preventDefault();
      const to = Math.min(TILES - 2, Math.max(1, pos + move));
      setFocus(to);
      refs.current[to]?.focus();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      pick(pos);
    }
  }

  const hex = (i: number) => rgbToHex(tiles[i]);
  return (
    <section
      data-game-root="gradient-sort"
      data-ready="1"
      data-n={daily.n}
      data-order={st.order.join(",")}
      data-finished={st.done ? "1" : "0"}
      data-practice={practice ? "1" : "0"}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
      <GameStatusBar lang={lang} n={daily.n} practice={practice} preview={daily.preview}>
        <span className="text-muted">{s.swaps(st.swaps)}</span>
      </GameStatusBar>
      {!st.done && <p className="mb-3 text-sm text-muted">{s.gradientHelp}</p>}
      <div role="group" aria-label={s.target} className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {st.order.map((tile, pos) => {
          const fixed = pos === 0 || pos === TILES - 1;
          return (
            <button
              key={pos}
              ref={(el) => {
                refs.current[pos] = el;
              }}
              type="button"
              data-tile-pos={pos}
              tabIndex={fixed ? -1 : pos === focus ? 0 : -1}
              disabled={st.done}
              aria-pressed={selected === pos}
              aria-label={`${s.tile(pos + 1)}${fixed ? ` (${s.fixed})` : ""}${selected === pos ? ` (${s.selected})` : ""}`}
              onClick={() => {
                setFocus(pos);
                pick(pos);
              }}
              onKeyDown={(e) => onKey(e, pos)}
              className={cn(
                "aspect-square rounded-lg border-2 transition-transform",
                fixed ? "cursor-default border-transparent" : "border-transparent hover:scale-105",
                selected === pos && "scale-105 border-[var(--color-text)] ring-2 ring-accent",
              )}
              style={{ background: hex(tile) }}
            >
              {fixed && <span className="text-xs font-bold text-white mix-blend-difference">●</span>}
            </button>
          );
        })}
      </div>
      {st.done && (
        <ResultPanel
          lang={lang}
          slug="gradient-sort"
          n={daily.n}
          practice={practice}
          title={s.solvedSwaps(st.swaps, st.min)}
          share={shareText(lang, "gradient-sort", daily.n, s.swaps(st.swaps), [`${"🟪".repeat(Math.min(st.swaps, 20))} (${st.min})`])}
          onPractice={() => setPracticeSeed(Date.now() >>> 0)}
          onBack={daily.preview ? undefined : () => setPracticeSeed(null)}
        />
      )}
    </section>
  );
}
