"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import PackPanel from "./PackPanel";
import SplitPanel from "./SplitPanel";
import { SPRITE_STRINGS } from "./strings";

type Tab = "split" | "pack";
const TABS: Tab[] = ["split", "pack"];

export default function SpriteSheetTool({ lang }: { lang: Locale }) {
  const s = SPRITE_STRINGS[lang];
  const [tab, setTab] = useState<Tab>("split");
  const refs = useRef<Record<Tab, HTMLButtonElement | null>>({ split: null, pack: null });

  // WAI-ARIA 탭 패턴: 좌우 화살표·Home·End로 이동하면서 바로 선택
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.indexOf(tab);
    let next: Tab | null = null;
    if (e.key === "ArrowRight") next = TABS[(i + 1) % TABS.length];
    else if (e.key === "ArrowLeft") next = TABS[(i - 1 + TABS.length) % TABS.length];
    else if (e.key === "Home") next = TABS[0];
    else if (e.key === "End") next = TABS[TABS.length - 1];
    if (next) {
      e.preventDefault();
      setTab(next);
      refs.current[next]?.focus();
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-center text-xs text-muted">{s.privacy}</p>
      <div role="tablist" aria-label={s.tabsLabel} className="flex gap-1 rounded-xl border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t}
            ref={(el) => {
              refs.current[t] = el;
            }}
            type="button"
            role="tab"
            id={`ss-tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`ss-panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={onKeyDown}
            className={cn(
              "flex-1 rounded-lg px-3 py-2 text-sm font-bold transition-colors",
              tab === t ? "bg-accent text-on-accent" : "text-muted hover:text-foreground",
            )}
          >
            {t === "split" ? s.tabSplit : s.tabPack}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-center text-xs text-muted">{s.accepts}</p>
      {/* 탭을 바꿔도 불러온 이미지가 남도록 두 패널을 모두 유지하고 숨기기만 한다 */}
      {TABS.map((t) => (
        <div key={t} role="tabpanel" id={`ss-panel-${t}`} aria-labelledby={`ss-tab-${t}`} hidden={tab !== t} tabIndex={0}>
          {t === "split" ? <SplitPanel s={s} active={tab === "split"} /> : <PackPanel s={s} active={tab === "pack"} />}
        </div>
      ))}
    </div>
  );
}
