import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/ToolPage";
import PixelArtUpscaler from "@/components/tools/pixel-art-upscale/PixelArtUpscaler";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/pixel-art-upscale">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? toolMetadata(lang, "pixel-art-upscale") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/tools/pixel-art-upscale">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolPage lang={lang} slug="pixel-art-upscale">
      <PixelArtUpscaler lang={lang} />
    </ToolPage>
  );
}
