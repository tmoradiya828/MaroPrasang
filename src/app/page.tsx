import Link from "next/link";
import type { Metadata } from "next";
import { SEED_TEMPLATES } from "@/lib/templates";
import { DICTS } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PageCta from "@/components/site/PageCta";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getServerLang();
  const copy = DICTS[lang].home;
  return { title: copy.metaTitle, description: copy.metaDescription };
}

const SHOWCASE = SEED_TEMPLATES.slice(0, 10);

export default async function LandingPage() {
  const { lang } = await getServerLang();
  const { home } = DICTS[lang];
  const hero = SHOWCASE[0];
  const heroBack = SHOWCASE[2];

  return (
    <>
      <SiteHeader />

      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div>
              <span className="hero-eyebrow">{home.eyebrow}</span>
              {lang !== "gu" ? <div className="hero-gujarati">મારો પ્રસંગ</div> : null}
              <h1>
                {home.heroTitleA} <em>{home.heroTitleEm}</em>
              </h1>
              <p className="lead">{home.lead}</p>
              <div className="row">
                <Link href="/register" className="btn btn-gold btn-lg">
                  {home.ctaStart}
                </Link>
                <Link href="/login" className="btn btn-white btn-lg">
                  {home.ctaDemo}
                </Link>
              </div>
              <div className="hero-trust">
                {home.trust.map((item) => (
                  <div key={item.label}>
                    <strong>{item.num}</strong> {item.label}
                  </div>
                ))}
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="hero-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/templates/${hero.slug}.png`} alt="" />
              </div>
              <div className="hero-card back">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/templates/${heroBack.slug}.png`} alt="" />
              </div>
              <div className="hero-badge">
                <span className="dot">✓</span>
                <span>
                  <strong>{home.badgeRsvpTitle}</strong>
                  <br />
                  {home.badgeRsvpText}
                </span>
              </div>
              <div className="hero-badge gold">
                <span className="dot" style={{ background: "#efe7fc", color: "#4c2394" }}>
                  ✦
                </span>
                <span>
                  <strong>{home.badgeCardTitle}</strong>
                  <br />
                  {home.badgeCardText}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features — short cards; the full breakdown lives on /features. */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{home.features.eyebrow}</span>
            <h2>{home.features.title}</h2>
            <p>{home.features.lead}</p>
          </div>
          <div className="grid-3">
            {home.features.items.map((feature) => (
              <div className="feature-card" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </div>
            ))}
          </div>
          <div className="page-links">
            <Link href="/features" className="btn btn-outline">
              {home.more.features} →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works — the four steps; timings, tips and checklists live on /how-it-works. */}
      <section className="section alt" id="how">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{home.how.eyebrow}</span>
            <h2>{home.how.title}</h2>
            <p>{home.how.lead}</p>
          </div>
          <div className="steps">
            {home.how.steps.map((step, index) => (
              <div className="step" key={step.title}>
                <div className="step-num">{index + 1}</div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
          <div className="page-links">
            <Link href="/how-it-works" className="btn btn-outline">
              {home.more.how} →
            </Link>
          </div>
        </div>
      </section>

      {/* Templates — the strip previews the gallery; every tile and the button open /invitation-templates. */}
      <section className="section" id="templates">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{home.templates.eyebrow}</span>
            <h2>{home.templates.title}</h2>
            <p>{home.templates.lead}</p>
          </div>
          <div className="template-strip">
            {SHOWCASE.map((template) => (
              <Link href="/invitation-templates" className="template-tile" key={template.slug} style={{ textDecoration: "none", color: "inherit" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/templates/${template.slug}.png`} alt={`${template.name} ${home.templates.alt}`} loading="lazy" />
                <div className="tile-name">
                  <span>{template.name}</span>
                  {template.isPremium ? (
                    <span className="badge badge-gold">{home.templates.premium}</span>
                  ) : (
                    <span className="badge badge-green">{home.templates.free}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
          <div className="page-links">
            <Link href="/invitation-templates" className="btn btn-outline">
              {home.more.templates} →
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing — the four plans at a glance; the comparison table and credits explainer live on /pricing. */}
      <section className="section alt" id="pricing">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{home.pricing.eyebrow}</span>
            <h2>{home.pricing.title}</h2>
            <p>{home.pricing.lead}</p>
          </div>
          <div className="price-grid">
            {home.pricing.plans.map((plan, index) => (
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
          <div className="page-links">
            <Link href="/pricing" className="btn btn-outline">
              {home.more.pricing} →
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ — the top questions; all 13 answers, grouped, live on /faq. */}
      <section className="section" id="faq">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{home.faq.eyebrow}</span>
            <h2>{home.faq.title}</h2>
          </div>
          <div className="faq-list">
            {home.faq.items.map((faq) => (
              <details className="faq-item" key={faq.q}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
          <div className="page-links">
            <Link href="/faq" className="btn btn-outline">
              {home.more.faq} →
            </Link>
          </div>
        </div>
      </section>

      <PageCta lang={lang} />
      <SiteFooter />
    </>
  );
}
