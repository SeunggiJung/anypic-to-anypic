"use client";

import type { Locale } from "@/lib/i18n";
import { getPlayStrings } from "./strings";

export default function PhotoColor({ lang }: { lang: Locale }) {
  return <p className="text-muted">{getPlayStrings(lang).loading}</p>;
}
