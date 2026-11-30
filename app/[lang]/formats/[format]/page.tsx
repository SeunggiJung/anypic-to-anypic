import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSenseScript from "@/components/AdSenseScript";
import AdSlot from "@/components/AdSlot";
import JsonLd from "@/components/JsonLd";
import { Mdx } from "@/components/mdx";
import { getFormatContent } from "@/lib/formatContent";
import { FORMAT_DETAIL_IDS, FORMATS, TRAITS, hasFormatDetail } from "@/lib/formats";
import { LOCALES, getMessages, isLocale, localePath } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo/meta";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => FORMAT_DETAIL_IDS.map((format) => ({ lang, format })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/formats/[format]">): Promise<Metadata> {
  const { lang, format } = await params;
  if (!isLocale(lang) || !hasFormatDetail(format)) return {};
  const c = getFormatContent(lang, format);
  return pageMetadata(lang, `/formats/${format}/`, { title: c.title, description: c.description, type: "article" });
}

/**
 * 형식 상세 페이지: 경로 → H1·요약 → 기본 정보 표(lib/formats.ts) → 본문(MDX) → 광고 → 다른 형식.
 * 본문은 content/formats/<lang>/<id>.mdx. 광고는 본문이 끝난 뒤에만 둔다.
 */
export default async function FormatDetailPage({ params }: PageProps<"/[lang]/formats/[format]">) {
  const { lang, format } = await params;
  if (!isLocale(lang) || !hasFormatDetail(format)) notFound();
  const t = getMessages(lang);
  const p = t.formatPage;
  const fp = t.formatsPage;
  const f = FORMATS[format];
  const c = getFormatContent(lang, format);
  const path = localePath(lang, `/formats/${format}/`);
  const others = FORMAT_DETAIL_IDS.filter((id) => id !== format);

  const onSite = [f.input && fp.read, f.output && (format === "avif" ? fp.writeAvif : fp.write)].filter(Boolean).join(" · ");
  const facts: Array<[string, string]> = [
    [p.factExtensions, f.extensions.map((e) => `.${e}`).join(", ")],
    [p.factMime, f.mime],
    [p.factYear, t.common.yearSuffix(f.year)],
    [p.factCompression, t.common.compression[f.compression]],
    [p.factTransparency, f.transparency ? t.common.supported : t.common.unsupported],
    [p.factAnimation, f.animation ? t.common.supported : t.common.unsupported],
    [p.factBrowser, TRAITS[format].browserOpen ? t.common.possible : t.common.impossible],
    [p.factOnSite, onSite],
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <AdSenseScript />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl(localePath(lang)) },
            { "@type": "ListItem", position: 2, name: fp.breadcrumb, item: absoluteUrl(localePath(lang, "/formats/")) },
            { "@type": "ListItem", position: 3, name: c.h1, item: absoluteUrl(path) },
          ],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: c.h1,
          description: c.description,
          inLanguage: lang,
          dateModified: c.updated,
          mainEntityOfPage: absoluteUrl(path),
          author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl(localePath(lang, "/about/")) },
          publisher: { "@type": "Organization", name: SITE_NAME },
        }}
      />

      <nav aria-label={t.nav.breadcrumb} className="mb-4 text-sm text-muted">
        <Link href={localePath(lang)} className="hover:text-accent">
          {t.nav.home}
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href={localePath(lang, "/formats/")} className="hover:text-accent">
          {fp.breadcrumb}
        </Link>{" "}
        <span aria-hidden="true">/</span> <span>{f.name}</span>
      </nav>

      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{c.h1}</h1>
        <p className="mt-3 text-muted">{c.lead}</p>
      </header>

      <section aria-labelledby="facts" className="mb-10 rounded-xl border border-border bg-surface p-4 sm:p-5">
        <h2 id="facts" className="mb-3 text-lg font-bold">
          {p.facts}
        </h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <article className="prose-content">
        <Mdx source={c.content} lang={lang} />
        <p className="text-sm text-muted">{t.tools.updated(c.updated)}</p>
      </article>

      <AdSlot name="content" />

      <section aria-labelledby="other-formats" className="mt-14">
        <h2 id="other-formats" className="mb-3 text-xl font-bold">
          {p.others}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {others.map((id) => (
            <li key={id}>
              <Link
                href={localePath(lang, `/formats/${id}/`)}
                className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-accent"
              >
                <span className="font-bold">{getFormatContent(lang, id).h1}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={localePath(lang, "/formats/")} className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-accent">
              <span className="font-bold">{fp.title}</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
