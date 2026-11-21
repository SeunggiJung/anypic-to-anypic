import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/ToolPage";
import CompressToSize from "@/components/tools/compress-to-size/CompressToSize";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/compress-to-size">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? toolMetadata(lang, "compress-to-size") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/tools/compress-to-size">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolPage lang={lang} slug="compress-to-size">
      <CompressToSize lang={lang} />
    </ToolPage>
  );
}
