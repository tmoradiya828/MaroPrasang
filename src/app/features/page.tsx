import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SitePageHero from "@/components/site/SitePageHero";
import PageCta from "@/components/site/PageCta";
import { DICTS } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { PAGES } from "@/lib/site-pages";
import { pageMetadata } from "@/lib/site-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getServerLang();
  const copy = PAGES[lang].features;
  return pageMetadata(copy.metaTitle, copy.metaDescription, "/features");
}

export default async function FeaturesPage() {
  const { lang } = await getServerLang();
  const { home, nav, common } = DICTS[lang];
  const copy = PAGES[lang].features;

  return (
    <>
      <SiteHeader />
      <SitePageHero
        crumbs={[{ href: "/", label: common.home }]}
        current={nav.features}
        title={copy.title}
        lead={copy.lead}
        actions={
          <>
            <Link href="/register" className="btn btn-gold btn-lg">
              {home.ctaStart}
            </Link>
            <Link href="/invitation-templates" className="btn btn-white btn-lg">
              {nav.templates}
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container">
          <div className="detail-grid">
            {home.features.items.map((item, index) => {
              const detail = copy.details[index];
              if (!detail) return null;
              return (
                <article className="detail-card" key={item.title}>
                  <div className="detail-head">
                    <div className="feature-icon" aria-hidden="true">
                      {item.icon}
                    </div>
                    <h2>{item.title}</h2>
                  </div>
                  <p>{detail.body}</p>
                  <ul className="check-list">
                    {detail.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{copy.metaTitle}</span>
            <h2>{copy.moreTitle}</h2>
            <p>{copy.moreLead}</p>
          </div>
          <div className="grid-4">
            {copy.more.map((card) => (
              <div className="feature-card" key={card.title}>
                <div className="feature-icon" aria-hidden="true">
                  {card.icon}
                </div>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            ))}
          </div>
          <div className="page-links">
            <Link href="/how-it-works" className="btn btn-outline">
              {nav.how} →
            </Link>
            <Link href="/pricing" className="btn btn-outline">
              {nav.pricing} →
            </Link>
            <Link href="/faq" className="btn btn-outline">
              {nav.faq} →
            </Link>
          </div>
        </div>
      </section>

      <PageCta lang={lang} />
      <SiteFooter />
    </>
  );
}
