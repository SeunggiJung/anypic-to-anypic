"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { deltaE2000, hslToRgb, rgbToHex } from "@/lib/play/color";
import { MAX_TRIES, colorMixEmoji, colorMixScore, colorMixTarget, type Hsl } from "@/lib/play/colorMix";
import { mulberry32, seedFor } from "@/lib/play/daily";
import { getResult, loadProgress, safeJson, saveProgress, saveResult } from "@/lib/play/storage";
import { GameStatusBar, ResultPanel, Swatch, shareText } from "./shared";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

interface Try {
  hsl: Hsl;
  score: number;
  dE: number;
}
interface State {
  tries: Try[];
  done: boolean;
}

const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
const isTry = (t: unknown): t is Try => {
  const v = t as Try;
  return !!v && !!v.hsl && num(v.hsl.h) && num(v.hsl.s) && num(v.hsl.l) && num(v.score) && num(v.dE);
};
const isTries = (v: unknown): v is Try[] => Array.isArray(v) && v.length <= MAX_TRIES && v.every(isTry);
const isState = (v: unknown): v is State => !!v && isTries((v as State).tries) && typeof (v as State).done === "boolean";

const START: Hsl = { h: 180, s: 50, l: 50 };
const hex = (c: Hsl) => rgbToHex(hslToRgb(c.h, c.s, c.l));

export default function ColorMix({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [practiceSeed, setPracticeSeed] = useState<number | null>(null);
  const [target, setTarget] = useState<Hsl | null>(null);
  const [cur, setCur] = useState<Hsl>(START);
  const [st, setSt] = useState<State>({ tries: [], done: false });
  const practice = practiceSeed !== null || !!daily?.preview;

  useEffect(() => {
    if (!daily) return;
    const seed = practiceSeed ?? (daily.preview ? daily.previewSeed : seedFor("color-mix", daily.n));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 오늘의 문제는 기기 날짜로 정해진다
    setTarget(colorMixTarget(mulberry32(seed)));
    setCur(START);
    if (practiceSeed !== null || daily.preview) {
      setSt({ tries: [], done: false });
      return;
    }
    const saved = safeJson(getResult("color-mix", daily.n)?.detail, isTries);
    const prog = loadProgress<unknown>("color-mix", daily.n);
    if (saved) setSt({ tries: saved, done: true });
    else setSt(isState(prog) ? prog : { tries: [], done: false });
  }, [daily, practiceSeed, practice]);

  if (!daily || !target) return <p className="text-muted">{s.loading}</p>;

  const best = st.tries.reduce((m, t) => Math.max(m, t.score), 0);
  function submit() {
    if (!daily || !target || st.done) return;
    const dE = deltaE2000(hslToRgb(target.h, target.s, target.l), hslToRgb(cur.h, cur.s, cur.l));
    const score = colorMixScore(dE);
    const tries = [...st.tries, { hsl: cur, score, dE }];
    const done = tries.length >= MAX_TRIES || score === 100;
    const next = { tries, done };
    setSt(next);
    if (practice) return;
    if (done) saveResult("color-mix", daily.n, { score: Math.max(...tries.map((t) => t.score)), detail: JSON.stringify(tries), finishedAt: new Date().toISOString() });
    else saveProgress("color-mix", daily.n, next);
  }

  const field = (key: keyof Hsl, label: string, max: number) => (
    <div className="grid grid-cols-[5rem_1fr_4.5rem] items-center gap-3">
      <label htmlFor={`cm-${key}`} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={`cm-${key}`}
        type="range"
        min={0}
        max={max}
        step={1}
        value={cur[key]}
        disabled={st.done}
        onChange={(e) => setCur({ ...cur, [key]: Number(e.target.value) })}
        className="w-full accent-[var(--color-accent)]"
      />
      <input
        name={`${key}-num`}
        type="number"
        min={0}
        max={max}
        value={cur[key]}
        disabled={st.done}
        aria-label={label}
        onChange={(e) => setCur({ ...cur, [key]: Math.min(max, Math.max(0, Math.round(Number(e.target.value) || 0))) })}
        className="w-full rounded-md border border-border bg-surface px-2 py-1 text-right"
      />
    </div>
  );

  return (
    <section
      data-game-root="color-mix"
      data-ready="1"
      data-n={daily.n}
      data-answer={`${target.h},${target.s},${target.l}`}
      data-finished={st.done ? "1" : "0"}
      data-practice={practice ? "1" : "0"}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
      <GameStatusBar lang={lang} n={daily.n} practice={practice} preview={daily.preview}>
        <span className="text-muted">
          {s.tryN(Math.min(st.tries.length + (st.done ? 0 : 1), MAX_TRIES), MAX_TRIES)}
          {st.tries.length > 0 && ` · ${s.best(best)}`}
        </span>
      </GameStatusBar>
      <div className="flex gap-3">
        <Swatch color={hex(target)} label={s.target} />
        <Swatch color={hex(cur)} label={s.yours} />
      </div>
      <div className="mt-5 grid gap-3">
        {field("h", s.hue, 359)}
        {field("s", s.saturation, 100)}
        {field("l", s.lightness, 100)}
      </div>
      {!st.done && (
        <button type="button" data-action="submit" onClick={submit} className="mt-5 w-full rounded-lg bg-accent px-4 py-3 font-bold !text-on-accent hover:bg-accent-hover">
          {s.submit}
        </button>
      )}
      {st.tries.length > 0 && (
        <ol className="mt-4 grid gap-2">
          {st.tries.map((t, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <span className="h-6 w-6 rounded border border-border" style={{ background: hex(t.hsl) }} aria-hidden="true" />
              <span>
                {colorMixEmoji(t.score)} {s.score(t.score)} · {s.dE(t.dE)}
              </span>
            </li>
          ))}
        </ol>
      )}
      {st.done && (
        <ResultPanel
          lang={lang}
          slug="color-mix"
          n={daily.n}
          practice={practice}
          title={s.best(best)}
          share={shareText(lang, "color-mix", daily.n, s.score(best), [st.tries.map((t) => colorMixEmoji(t.score)).join("")])}
          onPractice={() => setPracticeSeed(Date.now() >>> 0)}
          onBack={daily.preview ? undefined : () => setPracticeSeed(null)}
        >
          <p className="mt-2 text-sm">
            {s.answerWas}: {hex(target)} · HSL({target.h}, {target.s}%, {target.l}%)
          </p>
        </ResultPanel>
      )}
    </section>
  );
}
