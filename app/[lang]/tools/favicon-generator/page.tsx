import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/ToolPage";
import FaviconGenerator from "@/components/tools/favicon-generator/FaviconGenerator";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/favicon-generator">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? toolMetadata(lang, "favicon-generator") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/tools/favicon-generator">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolPage lang={lang} slug="favicon-generator">
      <FaviconGenerator lang={lang} />
    </ToolPage>
  );
}
