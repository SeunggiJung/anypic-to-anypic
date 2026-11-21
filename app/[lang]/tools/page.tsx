import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSenseScript from "@/components/AdSenseScript";
import { LOCALES, getMessages, isLocale, localePath } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo/meta";
import { TOOLS } from "@/lib/tools";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getMessages(lang).tools;
  return pageMetadata(lang, "/tools/", { title: t.metaTitle, description: t.metaDescription });
}

export default async function ToolsPage({ params }: PageProps<"/[lang]/tools">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getMessages(lang).tools;
  const card = "block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <AdSenseScript />
      <h1 className="text-3xl font-extrabold tracking-tight">{t.indexH1}</h1>
      <p className="mt-3 text-muted">{t.indexLead}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        <li>
          <Link href={localePath(lang)} className={card}>
            <h2 className="text-lg font-bold">{t.converterName}</h2>
            <p className="mt-1 text-sm text-muted">{t.converterSummary}</p>
          </Link>
        </li>
        {TOOLS.map((tool) => (
          <li key={tool.slug}>
            <Link href={localePath(lang, `/tools/${tool.slug}/`)} className={card}>
              <h2 className="text-lg font-bold">{tool.name[lang]}</h2>
              <p className="mt-1 text-sm text-muted">{tool.summary[lang]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
