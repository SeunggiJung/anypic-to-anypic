"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { msUntilNextPuzzle } from "@/lib/play/daily";
import { GAMES, type GameSlug } from "@/lib/play/games";
import { getResult } from "@/lib/play/storage";
import { getPlayStrings } from "./strings";

/** 결과 화면 아래: 오늘 아직 안 한 게임으로 이끌고, 다 했으면 남은 시간을 보여 준다 */
export default function NextGame({ lang, current, n }: { lang: Locale; current: GameSlug; n: number }) {
  const s = getPlayStrings(lang);
  const [left, setLeft] = useState<GameSlug[] | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 기록은 브라우저 저장소에만 있다
    setLeft(GAMES.map((g) => g.slug).filter((g) => g !== current && !getResult(g, n)));
  }, [current, n]);
  if (left === null) return null;
  const ms = msUntilNextPuzzle(new Date());
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const nextGame = GAMES.find((g) => g.slug === left[0]);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      {nextGame ? (
        <Link
          href={localePath(lang, `/play/${nextGame.slug}/`)}
          className="rounded-lg bg-accent px-4 py-2 font-bold !text-on-accent hover:bg-accent-hover"
          data-next-game={nextGame.slug}
        >
          {s.next(nextGame.name[lang])} →
        </Link>
      ) : (
        <p className="font-medium">{s.allDone}</p>
      )}
      <Link href={localePath(lang, "/play/")} className="text-accent underline underline-offset-2">
        {s.hub}
      </Link>
      <span className="text-sm text-muted">{s.nextIn(h, m)}</span>
    </div>
  );
}
