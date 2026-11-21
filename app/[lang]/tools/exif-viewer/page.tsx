import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/ToolPage";
import ExifViewer from "@/components/tools/exif-viewer/ExifViewer";
import { LOCALES, isLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/exif-viewer">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? toolMetadata(lang, "exif-viewer") : {};
}

export default async function Page({ params }: PageProps<"/[lang]/tools/exif-viewer">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolPage lang={lang} slug="exif-viewer">
      <ExifViewer lang={lang} />
    </ToolPage>
  );
}
