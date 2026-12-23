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
import { SEED_TEMPLATES, TEMPLATE_CATEGORIES } from "@/lib/templates";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getServerLang();
  const copy = PAGES[lang].templates;
  return pageMetadata(copy.metaTitle, copy.metaDescription, "/invitation-templates");
}

/** Seed templates grouped by category, in the order the categories are declared. */
const GROUPS = TEMPLATE_CATEGORIES.map((category) => ({
  category,
  templates: SEED_TEMPLATES.filter((template) => template.category === category.slug),
})).filter((group) => group.templates.length > 0);

export default async function InvitationTemplatesPage() {
  const { lang } = await getServerLang();
  const { home, nav, common } = DICTS[lang];
  const copy = PAGES[lang].templates;

  return (
    <>
      <SiteHeader />
      <SitePageHero
        crumbs={[{ href: "/", label: common.home }]}
        current={nav.templates}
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
          <div className="tpl-summary">
            <span className="badge badge-purple">{SEED_TEMPLATES.length}</span>
            <p>{copy.premiumNote}</p>
          </div>

          {GROUPS.map((group) => (
            <div className="tpl-group" key={group.category.slug}>
              <div className="tpl-group-head">
                <h2>{copy.categoryNames[group.category.slug] ?? group.category.name}</h2>
                <span className="tpl-count">
                  {group.templates.length} {nav.templates}
                </span>
              </div>
              <div className="tpl-grid">
                {group.templates.map((template) => (
                  <Link href="/register" className="tpl-tile" key={template.slug}>
                    <div className="tpl-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/templates/${template.slug}.png`} alt={`${template.name} ${home.templates.alt}`} loading="lazy" />
                    </div>
                    <div className="tpl-meta">
                      <div className="tpl-name">
                        <span>{template.name}</span>
                        {template.isPremium ? (
                          <span className="badge badge-gold">{home.templates.premium}</span>
                        ) : (
                          <span className="badge badge-green">{home.templates.free}</span>
                        )}
                      </div>
                      <span className="tpl-cta">{copy.useCta} →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}

          <p className="page-note center">
            <Link href="/templates">{copy.openApp} →</Link>
          </p>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="section-title">
            <span className="eyebrow">{copy.eyebrow}</span>
            <h2>{copy.stepsTitle}</h2>
            <p>{copy.stepsLead}</p>
          </div>
          <div className="steps steps-3">
            {copy.steps.map((step, index) => (
              <div className="step" key={step.title}>
                <div className="step-num">{index + 1}</div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PageCta lang={lang} />
      <SiteFooter />
    </>
  );
}
