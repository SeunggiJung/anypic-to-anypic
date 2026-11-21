import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import AdSenseScript from "@/components/AdSenseScript";
import AdSlot from "@/components/AdSlot";
import JsonLd from "@/components/JsonLd";
import { Mdx } from "@/components/mdx";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo/meta";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { getToolContent } from "@/lib/toolContent";
import { TOOLS, type ToolSlug } from "@/lib/tools";

/** 도구 페이지 메타데이터 (각 라우트의 generateMetadata에서 호출) */
export function toolMetadata(lang: Locale, slug: ToolSlug): Metadata {
  const c = getToolContent(lang, slug);
  return pageMetadata(lang, `/tools/${slug}/`, { title: c.title, description: c.description });
}

/**
 * 도구 페이지 공통 셸: 경로 표시 → H1·요약 → 도구 UI(children) → 설명 글(MDX) → 광고 → 다른 도구.
 * 광고는 도구 UI(파일 선택·다운로드 버튼)에서 멀리, 설명 글 뒤에만 둔다.
 */
export default function ToolPage({ lang, slug, children }: { lang: Locale; slug: ToolSlug; children: ReactNode }) {
  const t = getMessages(lang);
  const c = getToolContent(lang, slug);
  const path = localePath(lang, `/tools/${slug}/`);
  const others = TOOLS.filter((x) => x.slug !== slug);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <AdSenseScript />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl(localePath(lang)) },
            { "@type": "ListItem", position: 2, name: t.tools.indexH1, item: absoluteUrl(localePath(lang, "/tools/")) },
            { "@type": "ListItem", position: 3, name: c.h1, item: absoluteUrl(path) },
          ],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `${SITE_NAME} – ${c.h1}`,
          url: absoluteUrl(path),
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Any (Web browser)",
          inLanguage: lang,
          dateModified: c.updated,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description: c.description,
        }}
      />

      <nav aria-label={t.nav.breadcrumb} className="mb-4 text-sm text-muted">
        <Link href={localePath(lang)} className="hover:text-accent">
          {t.nav.home}
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href={localePath(lang, "/tools/")} className="hover:text-accent">
          {t.nav.tools}
        </Link>{" "}
        <span aria-hidden="true">/</span> <span>{c.h1}</span>
      </nav>

      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{c.h1}</h1>
        <p className="mt-3 text-muted">{c.lead}</p>
      </header>

      {children}

      <article className="prose-content mt-14">
        <Mdx source={c.content} lang={lang} />
        <p className="text-sm text-muted">{t.tools.updated(c.updated)}</p>
      </article>

      <AdSlot name="content" />

      <section aria-labelledby="other-tools" className="mt-14">
        <h2 id="other-tools" className="mb-3 text-xl font-bold">
          {t.tools.others}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link
                href={localePath(lang, `/tools/${o.slug}/`)}
                className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-accent"
              >
                <span className="font-bold">{o.name[lang]}</span>
                <span className="mt-1 block text-sm text-muted">{o.summary[lang]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
