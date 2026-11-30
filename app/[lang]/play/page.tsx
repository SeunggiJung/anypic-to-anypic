import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Hub from "@/components/play/Hub";
import PlayPage, { playMetadata } from "@/components/play/PlayPage";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/play">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? playMetadata(lang, "hub") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/play">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <PlayPage lang={lang} page="hub">
      <Hub lang={lang} />
    </PlayPage>
  );
}
