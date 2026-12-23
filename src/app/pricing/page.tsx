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
  const copy = PAGES[lang].pricing;
  return pageMetadata(copy.metaTitle, copy.metaDescription, "/pricing");
}

export default async function PricingPage() {
  const { lang } = await getServerLang();
  const { home, nav, common } = DICTS[lang];
  const copy = PAGES[lang].pricing;
  const plans = home.pricing.plans;

  return (
    <>
      <SiteHeader />
      <SitePageHero
        crumbs={[{ href: "/", label: common.home }]}
        current={nav.pricing}
        title={copy.title}
        lead={copy.lead}
        actions={
          <>
            <Link href="/register" className="btn btn-gold btn-lg">
              {home.ctaStart}
            </Link>
            <Link href="/faq" className="btn btn-white btn-lg">
              {nav.faq}
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container">
          <div className="price-grid">
            {plans.map((plan, index) => (
              <div className={`price-card${index === 2 ? " featured" : ""}`} key={plan.name}>
                <h3>{plan.name}</h3>
                <div className="price">
                  {plan.price} <small>{plan.per}</small>
                </div>
                <p className="muted small">{plan.desc}</p>
                <ul>
                  {plan.features.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <Link href="/register" className={`btn ${index === 2 ? "btn-primary" : "btn-outline"} btn-block`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="center muted small mt-3">{home.pricing.note}</p>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{copy.eyebrow}</span>
            <h2>{copy.compareTitle}</h2>
            <p>{copy.compareLead}</p>
          </div>
          <div className="compare-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">{copy.compareHead}</th>
                  {plans.map((plan) => (
                    <th scope="col" key={plan.name}>
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.compare.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {plans.map((plan, index) => (
                      <td key={plan.name} data-plan={plan.name}>
                        {row.values[index]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{copy.eyebrow}</span>
            <h2>{copy.creditsTitle}</h2>
            <p>{copy.creditsLead}</p>
          </div>
          <div className="grid-4">
            {copy.credits.map((card) => (
              <div className="feature-card" key={card.title}>
                <div className="feature-icon" aria-hidden="true">
                  {card.icon}
                </div>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            ))}
          </div>
          <div className="ask-card mt-3">
            <div>
              <h3>{copy.faqTitle}</h3>
              <p>{copy.faqLead}</p>
            </div>
            <Link href="/faq" className="btn btn-primary">
              {copy.faqCta}
            </Link>
          </div>
        </div>
      </section>

      <PageCta lang={lang} />
      <SiteFooter />
    </>
  );
}
