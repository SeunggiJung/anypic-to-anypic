"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { msUntilNextPuzzle } from "@/lib/play/daily";
import { GAMES, UPCOMING, type GameSlug } from "@/lib/play/games";
import { loadStore, streak, type GameResult } from "@/lib/play/storage";
import { getPlayStrings } from "./strings";
import { useDaily } from "./useDaily";

type Status = { result: GameResult | null; inProgress: boolean };

function resultText(lang: Locale, slug: GameSlug, r: GameResult): string {
  const s = getPlayStrings(lang);
  if (r.score === null) return s.failed;
  if (slug === "color-mix") return s.score(r.score);
  if (slug === "hex-guess") return s.solvedIn(r.score);
  return s.swaps(r.score);
}

export default function Hub({ lang }: { lang: Locale }) {
  const s = getPlayStrings(lang);
  const daily = useDaily();
  const [view, setView] = useState<{ status: Record<GameSlug, Status>; streak: number } | null>(null);
  const [ms, setMs] = useState(0);

  useEffect(() => {
    if (!daily) return;
    const store = loadStore();
    const status = Object.fromEntries(
      GAMES.map((g) => [g.slug, { result: store.results[g.slug]?.[daily.n] ?? null, inProgress: store.inProgress[g.slug]?.n === daily.n }]),
    ) as Record<GameSlug, Status>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 기록은 브라우저 저장소에만 있다
    setView({ status, streak: streak(store, daily.n) });
    const tick = () => setMs(msUntilNextPuzzle(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [daily]);

  const card = "block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent";
  return (
    <section aria-label={s.hub} data-hub>
      <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        {daily && <span className="font-bold">{s.today(daily.n)}</span>}
        {view && <span data-streak={view.streak}>{s.streak(view.streak)}</span>}
        {daily && <span className="text-muted">{s.nextIn(Math.floor(ms / 3_600_000), Math.floor((ms % 3_600_000) / 60_000))}</span>}
      </div>
      {daily && !daily.storageOk && <p className="mb-4 text-sm text-muted">{s.storageOff}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {GAMES.map((g) => {
          const st = view?.status[g.slug];
          const label = !st ? "" : st.result ? resultText(lang, g.slug, st.result) : st.inProgress ? s.inProgress : s.notPlayed;
          return (
            <li key={g.slug}>
              <Link href={localePath(lang, `/play/${g.slug}/`)} className={card} data-game={g.slug} data-done={st?.result ? "1" : "0"}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-bold">{g.name[lang]}</span>
                  <span className={st?.result ? "text-sm font-bold text-accent" : "text-sm text-muted"}>{label}</span>
                </span>
                <span className="mt-1 block text-sm text-muted">{g.summary[lang]}</span>
              </Link>
            </li>
          );
        })}
        {UPCOMING.map((g) => (
          <li key={g.slug}>
            <div className="h-full rounded-xl border border-dashed border-border p-5 text-muted">
              <span className="font-bold">{g.name[lang]}</span> <span className="text-sm">· {s.comingSoon}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
