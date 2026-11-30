"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { mulberry32, seedFor } from "@/lib/play/daily";
import { MAX_GUESSES, hexShareRow, hexTarget, judgeHex, parseHexGuess } from "@/lib/play/hexGuess";
import { getResult, loadProgress, saveProgress, saveResult } from "@/lib/play/storage";
import { cn } from "@/lib/utils";
import { GameStatusBar, ResultPanel, Swatch, shareText } from "./shared";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

interface State {
  guesses: string[];
  done: boolean;
}

const KEYS = "0123456789ABCDEF".split("");

export default function HexGuess({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [practiceSeed, setPracticeSeed] = useState<number | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);
  const [st, setSt] = useState<State>({ guesses: [], done: false });
  const practice = practiceSeed !== null;

  useEffect(() => {
    if (!daily) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 오늘의 문제는 기기 날짜로 정해진다
    setAnswer(hexTarget(mulberry32(practiceSeed ?? seedFor("hex-guess", daily.n))));
    setInput("");
    setError(false);
    if (practiceSeed !== null) {
      setSt({ guesses: [], done: false });
      return;
    }
    const saved = getResult("hex-guess", daily.n);
    if (saved) setSt({ guesses: JSON.parse(saved.detail) as string[], done: true });
    else setSt(loadProgress<State>("hex-guess", daily.n) ?? { guesses: [], done: false });
  }, [daily, practiceSeed]);

  if (!daily || !answer) return <p className="text-muted">{s.loading}</p>;

  const solved = st.guesses.includes(answer);
  function submit() {
    if (!daily || !answer || st.done) return;
    const g = parseHexGuess(input);
    if (!g) return setError(true);
    setError(false);
    setInput("");
    const guesses = [...st.guesses, g];
    const done = g === answer || guesses.length >= MAX_GUESSES;
    const next = { guesses, done };
    setSt(next);
    if (practice) return;
    if (done) saveResult("hex-guess", daily.n, { score: g === answer ? guesses.length : null, detail: JSON.stringify(guesses), finishedAt: new Date().toISOString() });
    else saveProgress("hex-guess", daily.n, next);
  }

  const cell = { exact: "bg-green-600 text-white border-green-600", near: "bg-yellow-400 text-black border-yellow-400", far: "bg-surface text-muted border-border" };
  const arrow = (d: "up" | "down" | null) => (d === "up" ? "↑" : d === "down" ? "↓" : "");

  return (
    <section
      data-game-root="hex-guess"
      data-ready="1"
      data-n={daily.n}
      data-answer={answer}
      data-finished={st.done ? "1" : "0"}
      data-practice={practice ? "1" : "0"}
      className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
      <GameStatusBar lang={lang} n={daily.n} practice={practice}>
        {!st.done && <span className="text-muted">{s.guessesLeft(MAX_GUESSES - st.guesses.length)}</span>}
      </GameStatusBar>
      <div className="flex gap-3">
        <Swatch color={`#${answer}`} label={s.target} />
      </div>

      <ol className="mt-4 grid gap-2">
        {st.guesses.map((g, i) => (
          <li key={i} data-guess-row className="flex items-center gap-1.5">
            <span className="mr-1 h-9 w-9 shrink-0 rounded border border-border" style={{ background: `#${g}` }} aria-hidden="true" />
            {judgeHex(g, answer).map((j, k) => (
              <span
                key={k}
                className={cn("flex h-9 w-9 flex-col items-center justify-center rounded border font-mono text-sm font-bold leading-none", cell[j.status])}
                aria-label={`${g[k]} ${s.digitStatus[j.status]}${j.dir ? ` ${j.dir === "up" ? s.up : s.down}` : ""}`}
              >
                {g[k]}
                <span className="text-[10px]">{arrow(j.dir)}</span>
              </span>
            ))}
          </li>
        ))}
      </ol>

      {!st.done && (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex gap-2">
            <span className="self-center font-mono text-lg">#</span>
            <input
              name="hex"
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase().slice(0, 7))}
              placeholder={s.hexPlaceholder}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={error}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-lg tracking-widest"
            />
            <button type="submit" data-action="guess" className="rounded-lg bg-accent px-4 py-2 font-bold !text-on-accent hover:bg-accent-hover">
              {s.guess}
            </button>
          </div>
          {error && <p className="mt-1 text-sm text-red-600">{s.invalidHex}</p>}
          <div className="mt-3 grid grid-cols-8 gap-1.5" aria-hidden="false">
            {KEYS.map((k) => (
              <button key={k} type="button" onClick={() => setInput((v) => (v.replace(/^#/, "").length < 6 ? v + k : v))} className="rounded-md border border-border py-2 font-mono font-bold hover:border-accent">
                {k}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setInput((v) => v.slice(0, -1))} className="mt-1.5 w-full rounded-md border border-border py-2 text-sm hover:border-accent">
            {s.backspace}
          </button>
        </form>
      )}

      {st.done && (
        <ResultPanel
          lang={lang}
          slug="hex-guess"
          n={daily.n}
          practice={practice}
          title={solved ? s.solvedIn(st.guesses.length) : s.notSolved}
          share={shareText(lang, "hex-guess", daily.n, `${solved ? st.guesses.length : "X"}/${MAX_GUESSES}`, st.guesses.map((g) => hexShareRow(judgeHex(g, answer))))}
          onPractice={() => setPracticeSeed(Date.now() >>> 0)}
          onBack={() => setPracticeSeed(null)}
        >
          <p className="mt-2 font-mono text-sm">
            {s.answerWas}: #{answer}
          </p>
        </ResultPanel>
      )}
    </section>
  );
}
