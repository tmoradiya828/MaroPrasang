import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SitePageHero from "@/components/site/SitePageHero";
import PageCta from "@/components/site/PageCta";
import { DICTS } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { LEGAL_EMAIL } from "@/lib/legal";
import { PAGES } from "@/lib/site-pages";
import { pageMetadata } from "@/lib/site-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getServerLang();
  const copy = PAGES[lang].faq;
  return pageMetadata(copy.metaTitle, copy.metaDescription, "/faq");
}

export default async function FaqPage() {
  const { lang } = await getServerLang();
  const { home, nav, common } = DICTS[lang];
  const copy = PAGES[lang].faq;

  return (
    <>
      <SiteHeader />
      <SitePageHero
        crumbs={[{ href: "/", label: common.home }]}
        current={nav.faq}
        title={copy.title}
        lead={copy.lead}
        actions={
          <>
            <Link href="/register" className="btn btn-gold btn-lg">
              {home.ctaStart}
            </Link>
            <Link href="/how-it-works" className="btn btn-white btn-lg">
              {nav.how}
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container">
          {copy.groups.map((group) => (
            <div className="faq-group" key={group.title}>
              <h2 className="faq-group-title">
                <span className="faq-group-icon" aria-hidden="true">
                  {group.icon}
                </span>
                {group.title}
              </h2>
              <div className="faq-list">
                {group.items.map((item) => (
                  <details className="faq-item" key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="ask-card">
            <div>
              <h3>{copy.moreTitle}</h3>
              <p>{copy.moreLead}</p>
            </div>
            <div className="row tight">
              <a href={`mailto:${LEGAL_EMAIL}`} className="btn btn-gold">
                {copy.emailCta}
              </a>
              <Link href="/privacy" className="btn btn-outline">
                {home.footer.privacy}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PageCta lang={lang} />
      <SiteFooter />
    </>
  );
}
