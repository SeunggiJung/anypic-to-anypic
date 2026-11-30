import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import AdSenseScript from "@/components/AdSenseScript";
import AdSlot from "@/components/AdSlot";
import JsonLd from "@/components/JsonLd";
import { Mdx } from "@/components/mdx";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { GAMES } from "@/lib/play/games";
import { getPlayContent, type PlayPageId } from "@/lib/playContent";
import { pageMetadata } from "@/lib/seo/meta";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

const pathOf = (page: PlayPageId) => (page === "hub" ? "/play/" : `/play/${page}/`);

export function playMetadata(lang: Locale, page: PlayPageId): Metadata {
  const c = getPlayContent(lang, page);
  return pageMetadata(lang, pathOf(page), { title: c.title, description: c.description });
}

/**
 * 게임 허브·게임 페이지 공통 셸: 경로 → H1·소개 → 게임(children) → 설명 글 → 광고 → 다른 게임.
 * 광고는 게임 영역에서 멀리, 설명 글이 끝난 뒤에만 둔다.
 */
export default function PlayPage({ lang, page, children }: { lang: Locale; page: PlayPageId; children: ReactNode }) {
  const t = getMessages(lang);
  const c = getPlayContent(lang, page);
  const hub = getPlayContent(lang, "hub");
  const path = localePath(lang, pathOf(page));
  const others = GAMES.filter((g) => g.slug !== page);

  const crumbs = [
    { name: SITE_NAME, item: absoluteUrl(localePath(lang)) },
    { name: hub.h1, item: absoluteUrl(localePath(lang, "/play/")) },
    ...(page === "hub" ? [] : [{ name: c.h1, item: absoluteUrl(path) }]),
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <AdSenseScript />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: x.item })),
        }}
      />
      {page !== "hub" && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: `${SITE_NAME} – ${c.h1}`,
            url: absoluteUrl(path),
            applicationCategory: "GameApplication",
            operatingSystem: "Any (Web browser)",
            inLanguage: lang,
            dateModified: c.updated,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            description: c.description,
          }}
        />
      )}

      <nav aria-label={t.nav.breadcrumb} className="mb-4 text-sm text-muted">
        <Link href={localePath(lang)} className="hover:text-accent">
          {t.nav.home}
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        {page === "hub" ? (
          <span>{hub.h1}</span>
        ) : (
          <>
            <Link href={localePath(lang, "/play/")} className="hover:text-accent">
              {hub.h1}
            </Link>{" "}
            <span aria-hidden="true">/</span> <span>{c.h1}</span>
          </>
        )}
      </nav>

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{c.h1}</h1>
        <p className="mt-3 text-muted">{c.lead}</p>
      </header>

      {children}

      <article className="prose-content mt-14">
        <Mdx source={c.content} lang={lang} />
        <p className="text-sm text-muted">{t.tools.updated(c.updated)}</p>
      </article>

      <AdSlot name="content" />

      {page !== "hub" && (
        <section aria-labelledby="other-games" className="mt-14">
          <h2 id="other-games" className="mb-3 text-xl font-bold">
            {t.play.others}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  href={localePath(lang, `/play/${g.slug}/`)}
                  className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-accent"
                >
                  <span className="font-bold">{g.name[lang]}</span>
                  <span className="mt-1 block text-sm text-muted">{g.summary[lang]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

