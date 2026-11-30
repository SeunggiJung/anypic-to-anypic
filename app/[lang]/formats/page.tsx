import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSenseScript from "@/components/AdSenseScript";
import JsonLd from "@/components/JsonLd";
import type { FormatLink, FormatsPageText } from "@/lib/formatText";
import { FORMAT_IDS, FORMATS, hasFormatDetail } from "@/lib/formats";
import { getGuide } from "@/lib/guides";
import { LOCALES, getMessages, isLocale, localePath, type Locale } from "@/lib/i18n";
import { FORMATS_PAGE as FORMATS_PAGE_EN } from "./text.en";
import { FORMATS_PAGE as FORMATS_PAGE_KO } from "./text.ko";
import { pageMetadata } from "@/lib/seo/meta";
import { INDEXABLE_PAIRS, getIndexablePair } from "@/lib/seo/pairs";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { getTool } from "@/lib/tools";
import {
  EQUAL_PSNR_ROWS,
  GRAPHIC_ROWS,
  GRAPHIC_SIZE,
  PHOTO_ROWS,
  PHOTO_SIZE,
  formatBytes,
  type MeasureRow,
} from "./measurements";

const PAGE_TEXT: Record<Locale, FormatsPageText> = { ko: FORMATS_PAGE_KO, en: FORMATS_PAGE_EN };

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/formats">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getMessages(lang);
  return pageMetadata(lang, "/formats/", { title: t.formatsPage.metaTitle, description: t.formatsPage.metaDescription });
}

/** 링크 대상이 실제로 있는 페이지인지 (다른 작업에서 글·도구·조합이 바뀌어도 깨진 링크를 만들지 않도록) */
function linkExists(lang: Locale, href: string): boolean {
  const guide = href.match(/^\/guides\/([^/]+)\/$/);
  if (guide) return Boolean(getGuide(lang, guide[1]));
  const tool = href.match(/^\/tools\/([^/]+)\/$/);
  if (tool) return Boolean(getTool(tool[1]));
  const pair = href.match(/^\/([a-z]+-to-[a-z]+)\/$/);
  if (pair) return Boolean(getIndexablePair(pair[1]));
  return true;
}

function rowLabel(row: MeasureRow, lang: Locale): string {
  return typeof row.label === "string" ? row.label : row.label[lang];
}

export default async function FormatsPage({ params }: PageProps<"/[lang]/formats">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getMessages(lang);
  const p = t.formatsPage;
  const c = PAGE_TEXT[lang];
  const links = (list: FormatLink[]) => list.filter((l) => linkExists(lang, l.href));
  const chip =
    "inline-block rounded-lg border border-border bg-surface px-3 py-1.5 text-sm hover:border-accent hover:text-accent";
  const tableWrap = "overflow-x-auto";
  const psnrCell = (row: MeasureRow) =>
    row.psnr === undefined ? "–" : row.psnr === "lossless" ? p.lossless : `${row.psnr.toFixed(1)}dB`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <AdSenseScript />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl(localePath(lang)) },
            { "@type": "ListItem", position: 2, name: p.breadcrumb, item: absoluteUrl(localePath(lang, "/formats/")) },
          ],
        }}
      />

      <h1 className="text-3xl font-extrabold tracking-tight">{p.title}</h1>
      <div className="prose-content max-w-3xl">
        {c.intro.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>

      <nav aria-label={p.jumpTo} className="mt-4">
        <ul className="flex flex-wrap gap-2">
          {FORMAT_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className={chip}>
                {FORMATS[id].name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="table" className="prose-content">
        <h2 id="table" className="scroll-mt-20">
          {p.tableTitle}
        </h2>
        <div className={tableWrap}>
          <table className="min-w-[48rem]">
            <thead>
              <tr>
                <th scope="col">{p.colFormat}</th>
                <th scope="col">{p.colCompression}</th>
                <th scope="col">{p.colTransparency}</th>
                <th scope="col">{p.colAnimation}</th>
                <th scope="col">{p.colUse}</th>
                <th scope="col">{p.colBrowser}</th>
                <th scope="col">{p.colConverter}</th>
              </tr>
            </thead>
            <tbody>
              {FORMAT_IDS.map((id) => {
                const f = FORMATS[id];
                const r = c.rows[id];
                const io = [f.input && p.read, f.output && (id === "avif" ? p.writeAvif : p.write)].filter(Boolean);
                return (
                  <tr key={id}>
                    <th scope="row">
                      <a href={`#${id}`}>{f.name}</a>
                    </th>
                    <td>{r.compression}</td>
                    <td>{r.transparency}</td>
                    <td>{r.animation}</td>
                    <td>{r.use}</td>
                    <td>{r.browser}</td>
                    <td>{io.join(" · ")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">{c.tableNote}</p>
      </section>

      <section aria-labelledby="choose" className="prose-content">
        <h2 id="choose" className="scroll-mt-20">
          {p.choicesTitle}
        </h2>
        <div className={tableWrap}>
          <table className="min-w-[40rem]">
            <thead>
              <tr>
                <th scope="col">{p.colNeed}</th>
                <th scope="col">{p.colPick}</th>
                <th scope="col">{p.colWhy}</th>
              </tr>
            </thead>
            <tbody>
              {c.choices.map((ch) => (
                <tr key={ch.need}>
                  <td>{ch.need}</td>
                  <td className="whitespace-nowrap font-semibold">{ch.pick}</td>
                  <td>
                    {ch.why}
                    {ch.link && linkExists(lang, ch.link.href) && (
                      <>
                        {" "}
                        <Link href={localePath(lang, ch.link.href)}>{ch.link.label} →</Link>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="measured" className="prose-content">
        <h2 id="measured" className="scroll-mt-20">
          {p.measureTitle}
        </h2>
        {c.measure.intro.map((s) => (
          <p key={s}>{s}</p>
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 export(images.unoptimized)라 next/image의 이점이 없다 */}
        <img
          src="/images/formats/test-images.jpg"
          alt={c.measure.imagesAlt}
          width={872}
          height={256}
          loading="lazy"
          decoding="async"
          className="my-4 h-auto max-w-full rounded-lg border border-border"
        />

        <h3>
          {c.measure.photoTitle} ({PHOTO_SIZE})
        </h3>
        <div className={tableWrap}>
          <table>
            <thead>
              <tr>
                <th scope="col">{p.colSetting}</th>
                <th scope="col">{p.colSize}</th>
                <th scope="col">{p.colPsnr}</th>
                <th scope="col">{p.colNote}</th>
              </tr>
            </thead>
            <tbody>
              {PHOTO_ROWS.map((row) => (
                <tr key={rowLabel(row, lang)}>
                  <th scope="row">{rowLabel(row, lang)}</th>
                  <td>{formatBytes(row.bytes)}</td>
                  <td>{psnrCell(row)}</td>
                  <td>{row.note ? c.measure.notes[row.note] : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>{c.measure.photoNote}</p>

        <h3>{c.measure.equalTitle}</h3>
        <div className={tableWrap}>
          <table>
            <thead>
              <tr>
                <th scope="col">{p.colTarget}</th>
                <th scope="col">JPG</th>
                <th scope="col">WebP</th>
                <th scope="col">AVIF</th>
              </tr>
            </thead>
            <tbody>
              {EQUAL_PSNR_ROWS.map((row) => (
                <tr key={row.psnr}>
                  <th scope="row">{row.psnr}dB</th>
                  <td>{row.jpg.toFixed(1)}KB</td>
                  <td>
                    {row.webp.toFixed(1)}KB ({p.smaller(Math.round((1 - row.webp / row.jpg) * 100))})
                  </td>
                  <td>
                    {row.avif.toFixed(1)}KB ({p.smaller(Math.round((1 - row.avif / row.jpg) * 100))})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>{c.measure.equalNote}</p>

        <h3>
          {c.measure.graphicTitle} ({GRAPHIC_SIZE})
        </h3>
        <div className={tableWrap}>
          <table>
            <thead>
              <tr>
                <th scope="col">{p.colSetting}</th>
                <th scope="col">{p.colSize}</th>
                <th scope="col">{p.colNote}</th>
              </tr>
            </thead>
            <tbody>
              {GRAPHIC_ROWS.map((row) => (
                <tr key={rowLabel(row, lang)}>
                  <th scope="row">{rowLabel(row, lang)}</th>
                  <td>{formatBytes(row.bytes)}</td>
                  <td>{row.note ? c.measure.notes[row.note] : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>{c.measure.graphicNote}</p>
        <figure className="my-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 export(images.unoptimized)라 next/image의 이점이 없다 */}
          <img
            src="/images/formats/logo-edge-png-gif-jpg.png"
            alt={c.measure.figureAlt}
            width={1234}
            height={466}
            loading="lazy"
            decoding="async"
            className="h-auto max-w-full rounded-lg border border-border"
          />
          <figcaption className="mt-2 text-sm text-muted">{c.measure.figureCaption}</figcaption>
        </figure>
      </section>

      <section aria-labelledby="each" className="prose-content">
        <h2 id="each" className="scroll-mt-20">
          {p.sectionsTitle}
        </h2>
        {FORMAT_IDS.map((id) => {
          const f = FORMATS[id];
          const s = c.sections[id];
          const related = links(s.links);
          const pairs = INDEXABLE_PAIRS.filter((x) => x.from === id || x.to === id);
          return (
            <section key={id} aria-labelledby={id}>
              <h3 id={id} className="scroll-mt-20">
                {f.name} <span className="text-sm font-normal text-muted">{f.extensions.map((e) => `.${e}`).join(" ")}</span>
              </h3>
              {s.body.map((b) => (
                <p key={b}>{b}</p>
              ))}
              {hasFormatDetail(id) && (
                <p>
                  <Link href={localePath(lang, `/formats/${id}/`)} className="font-bold">
                    {t.formatPage.more(f.name)} →
                  </Link>
                </p>
              )}
              {related.length > 0 && (
                <ul>
                  {related.map((l) => (
                    <li key={l.href}>
                      <Link href={localePath(lang, l.href)}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              )}
              {pairs.length > 0 && (
                <p className="text-sm">
                  <span className="text-muted">{p.convertChips}: </span>
                  {pairs.map((x, i) => (
                    <span key={x.slug}>
                      {i > 0 && " · "}
                      <Link href={localePath(lang, `/${x.slug}/`)}>
                        {FORMATS[x.from].name} → {FORMATS[x.to].name}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
              <p className="text-sm">
                <a href="#table">↑ {p.backToTable}</a>
              </p>
            </section>
          );
        })}
      </section>
    </div>
  );
}
