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
  const copy = PAGES[lang].how;
  return pageMetadata(copy.metaTitle, copy.metaDescription, "/how-it-works");
}

export default async function HowItWorksPage() {
  const { lang } = await getServerLang();
  const { home, nav, common } = DICTS[lang];
  const copy = PAGES[lang].how;

  return (
    <>
      <SiteHeader />
      <SitePageHero
        crumbs={[{ href: "/", label: common.home }]}
        current={nav.how}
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
          <ol className="how-list">
            {home.how.steps.map((step, index) => {
              const detail = copy.steps[index];
              if (!detail) return null;
              return (
                <li className="how-item" key={step.title}>
                  <div className="how-rail" aria-hidden="true">
                    <div className="how-num">{index + 1}</div>
                  </div>
                  <div className="how-body">
                    <div className="how-head">
                      <h2>{step.title}</h2>
                      <span className="time-chip">{detail.time}</span>
                    </div>
                    <p>{detail.body}</p>
                    <ul className="check-list">
                      {detail.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{copy.eyebrow}</span>
            <h2>{copy.tipsTitle}</h2>
            <p>{copy.tipsLead}</p>
          </div>
          <div className="grid-3">
            {copy.tips.map((tip) => (
              <div className="feature-card" key={tip.title}>
                <div className="feature-icon" aria-hidden="true">
                  {tip.icon}
                </div>
                <h3>{tip.title}</h3>
                <p>{tip.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="ready-box">
            <h2>{copy.readyTitle}</h2>
            <ul className="check-list check-cols">
              {copy.ready.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="page-links">
              <Link href="/pricing" className="btn btn-outline">
                {nav.pricing} →
              </Link>
              <Link href="/faq" className="btn btn-outline">
                {nav.faq} →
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
