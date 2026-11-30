"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getPlayStrings } from "./strings";

/** 결과 문구 복사. 클립보드가 막히면 문구를 보여 직접 복사하게 한다 */
export default function ShareBox({ lang, text }: { lang: Locale; text: string }) {
  const s = getPlayStrings(lang);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <div className="mt-4">
      <button type="button" onClick={copy} className="rounded-lg border border-border bg-surface px-4 py-2 font-bold hover:border-accent">
        {state === "copied" ? s.copied : s.share}
      </button>
      {state === "failed" && <p className="mt-2 text-sm text-muted">{s.copyFailed}</p>}
      <pre data-share className="mt-2 whitespace-pre-wrap rounded-lg bg-surface p-3 text-sm" aria-live="polite">
        {text}
      </pre>
    </div>
  );
}
