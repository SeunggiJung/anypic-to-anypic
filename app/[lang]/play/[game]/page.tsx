import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ColorMix from "@/components/play/ColorMix";
import GradientSort from "@/components/play/GradientSort";
import HexGuess from "@/components/play/HexGuess";
import PhotoColor from "@/components/play/PhotoColor";
import PixelFill from "@/components/play/PixelFill";
import PlayPage, { playMetadata } from "@/components/play/PlayPage";
import { LOCALES, isLocale } from "@/lib/i18n";
import { GAME_SLUGS, getGame } from "@/lib/play/games";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => GAME_SLUGS.map((game) => ({ lang, game })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/play/[game]">): Promise<Metadata> {
  const { lang, game } = await params;
  const g = getGame(game);
  return isLocale(lang) && g ? playMetadata(lang, g.slug) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/play/[game]">) {
  const { lang, game } = await params;
  const g = getGame(game);
  if (!isLocale(lang) || !g) notFound();
  const Game = { "color-mix": ColorMix, "hex-guess": HexGuess, "gradient-sort": GradientSort, "photo-color": PhotoColor, "pixel-fill": PixelFill }[g.slug];
  return (
    <PlayPage lang={lang} page={g.slug}>
      <Game lang={lang} />
    </PlayPage>
  );
}
