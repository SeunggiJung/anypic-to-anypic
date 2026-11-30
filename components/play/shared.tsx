"use client";

import type { ReactNode } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { GAMES, type GameSlug } from "@/lib/play/games";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import NextGame from "./NextGame";
import ShareBox from "./ShareBox";
import { getPlayStrings } from "./strings";

/** 공유 문구: 사이트 이름 · 게임 이름 · 번호 · 요약, 결과 줄, 게임 주소 */
export function shareText(lang: Locale, slug: GameSlug, n: number, summary: string, rows: string[]): string {
  const name = GAMES.find((g) => g.slug === slug)!.name[lang];
  return [`${SITE_NAME} ${name} #${n} ${summary}`, ...rows, absoluteUrl(localePath(lang, `/play/${slug}/`))].join("\n");
}

/** 오늘/연습 표시 줄 */
export function GameStatusBar({ lang, n, practice, preview, children }: { lang: Locale; n: number; practice: boolean; preview?: boolean; children?: ReactNode }) {
  const s = getPlayStrings(lang);
  return (
    <>
      {preview && <p className="mb-2 text-sm text-muted">{s.previewNote}</p>}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-bold">{practice ? s.practiceRound : s.today(n)}</span>
        {children}
      </div>
    </>
  );
}

/** 끝난 뒤의 공통 영역: 결과 문장, (오늘 문제일 때) 공유·다음 게임, 연습 버튼 */
export function ResultPanel({
  lang,
  slug,
  n,
  practice,
  title,
  share,
  onPractice,
  onBack,
  children,
}: {
  lang: Locale;
  slug: GameSlug;
  n: number;
  practice: boolean;
  title: string;
  share: string;
  onPractice: () => void;
  onBack?: () => void;
  children?: ReactNode;
}) {
  const s = getPlayStrings(lang);
  return (
    <div data-result className="mt-6 rounded-xl border border-accent/40 bg-accent-soft p-4">
      <p className="text-lg font-bold">{title}</p>
      {children}
      {!practice && <ShareBox lang={lang} text={share} />}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" data-action="practice" onClick={onPractice} className="rounded-lg border border-border bg-surface px-4 py-2 font-bold hover:border-accent">
          {s.practiceAgain}
        </button>
        {practice && onBack && (
          <button type="button" onClick={onBack} className="rounded-lg border border-border bg-surface px-4 py-2 hover:border-accent">
            {s.backToDaily}
          </button>
        )}
      </div>
      {!practice && <NextGame lang={lang} current={slug} n={n} />}
    </div>
  );
}

export function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <figure className="flex-1">
      <div className="h-32 rounded-xl border border-border sm:h-40" style={{ background: color }} role="img" aria-label={label} />
      <figcaption className="mt-1 text-center text-sm text-muted">{label}</figcaption>
    </figure>
  );
}
