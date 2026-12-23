import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { DICTS } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { LEGAL, LEGAL_EMAIL } from "@/lib/legal";

type Kind = "privacy" | "terms";

export async function legalMetadata(kind: Kind): Promise<Metadata> {
  const { lang } = await getServerLang();
  const doc = LEGAL[lang][kind];
  // The root layout appends "· MaroPrasang" to every child title, so pass only the document title here.
  const title = `${doc.title} · MaroPrasang`;
  return { title: doc.title, description: doc.intro.slice(0, 155), alternates: { canonical: `/${kind}` }, openGraph: { title, description: doc.intro.slice(0, 155) } };
}

/**
 * Shared layout for the Privacy Policy and Terms & Conditions pages:
 * purple hero band, sticky table of contents and the numbered sections.
 */
export default async function LegalPage({ kind }: { kind: Kind }) {
  const { lang } = await getServerLang();
  const { home } = DICTS[lang];
  const doc = LEGAL[lang][kind];
  const other: { kind: Kind; title: string }[] = (["privacy", "terms"] as Kind[]).filter((k) => k !== kind).map((k) => ({ kind: k, title: LEGAL[lang][k].title }));
  const withEmail = (text: string) => text.replace("{email}", LEGAL_EMAIL);

  return (
    <>
      <SiteHeader />
      <section className="legal-hero">
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold-200)" }}>
            MaroPrasang · {home.footer.legal}
          </span>
          <h1>{doc.title}</h1>
          <p className="legal-updated">{doc.updated}</p>
          <p className="legal-intro">{doc.intro}</p>
        </div>
      </section>

      <div className="container">
        <div className="legal-layout">
          <nav className="legal-toc" aria-label={doc.title}>
            <div className="legal-toc-title">{doc.title}</div>
            <ol>
              {doc.sections.map((section, index) => (
                <li key={section.heading}>
                  <a href={`#s${index + 1}`}>{section.heading}</a>
                </li>
              ))}
            </ol>
            <div className="legal-toc-other">
              {other.map((item) => (
                <Link key={item.kind} href={`/${item.kind}`}>
                  {item.title} →
                </Link>
              ))}
            </div>
          </nav>

          <article className="legal-doc">
            {doc.sections.map((section, index) => (
              <section key={section.heading} id={`s${index + 1}`}>
                <h2>{section.heading}</h2>
                {section.body?.map((paragraph) => (
                  <p key={paragraph}>{withEmail(paragraph)}</p>
                ))}
                {section.list ? (
                  <ul>
                    {section.list.map((item) => (
                      <li key={item}>{withEmail(item)}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
            <div className="legal-foot">
              {other.map((item) => (
                <Link key={item.kind} href={`/${item.kind}`} className="btn btn-outline btn-sm">
                  {item.title}
                </Link>
              ))}
            </div>
          </article>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
