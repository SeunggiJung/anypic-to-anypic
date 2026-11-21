import type { PairContent } from "../../../seo/pairLogic";
import type { Pair } from "../../../seo/pairs";
import { PAIR_NOTES } from "./pairNotes";

/** 조합 페이지 본문. 형식 특성에서 문장을 찍어 내지 않고, pairNotes.ts에 직접 쓴 내용만 돌려준다. */
export function buildPairContent(pair: Pair): PairContent {
  const c = (PAIR_NOTES as Record<string, PairContent>)[pair.slug];
  if (!c) throw new Error(`pair content missing: ${pair.slug}`);
  return c;
}
