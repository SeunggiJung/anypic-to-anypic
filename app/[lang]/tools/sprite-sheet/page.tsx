import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/ToolPage";
import SpriteSheetTool from "@/components/tools/sprite-sheet/SpriteSheetTool";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/sprite-sheet">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? toolMetadata(lang, "sprite-sheet") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/tools/sprite-sheet">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolPage lang={lang} slug="sprite-sheet">
      <SpriteSheetTool lang={lang} />
    </ToolPage>
  );
}
