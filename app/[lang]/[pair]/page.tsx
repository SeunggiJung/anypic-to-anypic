import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import AdSenseScript from "@/components/AdSenseScript";
import AdSlot from "@/components/AdSlot";
import Converter from "@/components/Converter";
import Faq from "@/components/Faq";
import JsonLd from "@/components/JsonLd";
import { FORMATS, formatHref } from "@/lib/formats";
import { LOCALES, getMessages, isLocale, localePath, type Locale } from "@/lib/i18n";
import { buildPairContent } from "@/lib/i18n/pairContent";
import { pageMetadata } from "@/lib/seo/meta";
import { INLINE_LINK, type PairTable } from "@/lib/seo/pairLogic";
import { INDEXABLE_PAIRS, PAIRS, getIndexablePair, getPair } from "@/lib/seo/pairs";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => PAIRS.map((p) => ({ lang, pair: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[pair]">): Promise<Metadata> {
  const { lang, pair: slug } = await params;
  const pair = getPair(slug);
  if (!isLocale(lang) || !pair) return {};
  const c = buildPairContent(lang, pair);
  return pageMetadata(lang, `/${pair.slug}/`, { title: c.title, description: c.description, noindex: !pair.indexable });
}

/** 문장 속 `[글자](/경로/)`를 언어 접두사가 붙은 링크로 바꾼다 */
function Rich({ text, lang }: { text: string; lang: Locale }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_LINK)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <Link key={at} href={localePath(lang, m[2])}>
        {m[1]}
      </Link>,
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

function Table({ table }: { table: PairTable }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <caption className="mb-2 text-left text-sm font-semibold">{table.caption}</caption>
        <thead>
          <tr>
            {table.head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="font-medium">
                    {cell}
                  </th>
                ) : (
                  <td key={j}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MAX_SAME_FROM = 4;
const MAX_SAME_TO = 3;

export default async function PairPage({ params }: PageProps<"/[lang]/[pair]">) {
  const { lang, pair: slug } = await params;
  const pair = getPair(slug);
  if (!isLocale(lang) || !pair) notFound();

  const t = getMessages(lang);
  const from = FORMATS[pair.from];
  const to = FORMATS[pair.to];
  const c = buildPairContent(lang, pair);
  const m = c.measured;
  const path = localePath(lang, `/${pair.slug}/`);

  const sameFrom = INDEXABLE_PAIRS.filter((p) => p.from === pair.from && p.to !== pair.to).slice(0, MAX_SAME_FROM);
  const sameTo = INDEXABLE_PAIRS.filter((p) => p.to === pair.to && p.from !== pair.from).slice(0, MAX_SAME_TO);
  const reverse = getIndexablePair(`${pair.to}-to-${pair.from}`);
  const chip = "inline-block rounded-lg border border-border bg-surface px-3 py-1.5 hover:border-accent hover:text-accent";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      {pair.indexable && <AdSenseScript />}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl(localePath(lang)) },
            { "@type": "ListItem", position: 2, name: c.h1, item: absoluteUrl(path) },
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
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description: c.description,
        }}
      />

      <nav aria-label={t.nav.breadcrumb} className="mb-4 text-sm text-muted">
        <Link href={localePath(lang)} className="hover:text-accent">
          {t.pair.breadcrumbHome}
        </Link>{" "}
        <span aria-hidden="true">/</span> <span>{c.h1}</span>
      </nav>

      {/* 첫 화면: 이 조합이 어떤 상황을 위한 페이지인지 → (필요하면) 더 맞는 도구 안내 → 변환기 → 이 조합의 함정 */}
      <header className="prose-content mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{c.h1}</h1>
        {c.purpose.map((p) => (
          <p key={p} className="text-muted">
            <Rich text={p} lang={lang} />
          </p>
        ))}
      </header>

      {c.callout && (
        <aside className="mb-6 rounded-xl border border-accent bg-accent-soft p-4 text-sm leading-relaxed [&_a]:font-semibold [&_a]:text-accent [&_a]:underline">
          <p className="mb-1 text-base font-bold">{c.callout.title}</p>
          <p>
            <Rich text={c.callout.body} lang={lang} />
          </p>
        </aside>
      )}

      <Converter initialOutput={pair.to} inputHint={from.name} />

      <section
        aria-labelledby="watch-heading"
        className="mt-8 rounded-xl border border-border bg-surface p-5 text-sm leading-relaxed [&_a]:text-accent [&_a]:underline"
      >
        <h2 id="watch-heading" className="mb-2 text-lg font-bold">
          {t.pair.watchTitle}
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          {c.watchOut.map((w) => (
            <li key={w}>
              <Rich text={w} lang={lang} />
            </li>
          ))}
        </ul>
      </section>

      <article className="prose-content mt-12">
        <h2>{t.pair.measuredTitle}</h2>
        <p>
          <strong>{t.pair.measuredInput}:</strong> <Rich text={m.input} lang={lang} />
        </p>
        <p>
          <strong>{t.pair.measuredSettings}:</strong> <Rich text={m.settings} lang={lang} />
        </p>
        {m.tables.map((tb) => (
          <Table key={tb.caption} table={tb} />
        ))}
        {m.image && (
          // eslint-disable-next-line @next/next/no-img-element -- 정적 export(images.unoptimized)라 next/image의 이점이 없다
          <img
            src={m.image.src}
            alt={m.image.alt}
            width={m.image.width}
            height={m.image.height}
            loading="lazy"
            decoding="async"
            className="my-4 h-auto max-w-full rounded-lg border border-border"
          />
        )}
        <p>
          <strong>{t.pair.measuredTakeaway}:</strong> <Rich text={m.takeaway} lang={lang} />
        </p>
        <p className="text-sm text-muted">
          {t.pair.measuredNote}: <Rich text={m.note} lang={lang} />
        </p>

        {c.sections.map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            {s.body.map((b) => (
              <p key={b}>
                <Rich text={b} lang={lang} />
              </p>
            ))}
          </section>
        ))}

        {/* 형식 설명: 상세 페이지가 있는 형식(BMP·TIFF·AVIF·ICO·SVG)은 그 페이지로, 나머지는 /formats/#id 섹션으로 (formatHref) */}
        <p>
          {t.pair.learnFormats} <Link href={localePath(lang, formatHref(from.id))}>{t.formatPage.h1(from.name)}</Link>
          {" · "}
          <Link href={localePath(lang, formatHref(to.id))}>{t.formatPage.h1(to.name)}</Link>
        </p>
      </article>

      {pair.indexable && <AdSlot name="content" />}

      <Faq items={c.faq} heading={t.pair.faqTitle(from.name, to.name)} />

      <section aria-labelledby="links-heading" className="mt-14">
        <h2 id="links-heading" className="mb-3 text-xl font-bold">
          {t.pair.linksTitle}
        </h2>
        <ul className="space-y-2 text-sm">
          {c.links.map((l) => (
            <li key={l.href}>
              <Link href={localePath(lang, l.href)} className="font-semibold text-accent hover:underline">
                {l.label}
              </Link>
              <span className="text-muted"> – {l.note}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="related-heading" className="mt-10">
        <h2 id="related-heading" className="mb-3 text-xl font-bold">
          {t.pair.relatedTitle}
        </h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {reverse && (
            <li>
              <Link
                href={localePath(lang, `/${reverse.slug}/`)}
                className="inline-block rounded-lg border border-accent px-3 py-1.5 font-semibold text-accent hover:bg-accent-soft"
              >
                {t.pair.reverse(to.name, from.name)}
              </Link>
            </li>
          )}
          {[...sameFrom, ...sameTo].map((p) => (
            <li key={p.slug}>
              <Link href={localePath(lang, `/${p.slug}/`)} className={chip}>
                {FORMATS[p.from].name} → {FORMATS[p.to].name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
