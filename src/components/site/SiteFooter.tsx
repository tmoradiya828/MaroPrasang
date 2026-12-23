"use client";

import Link from "next/link";
import { LanguageLinks } from "@/components/i18n/LanguageSwitcher";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { SITE_PAGES } from "@/lib/site-meta";

/** Shared marketing footer for the home page, the standalone marketing pages and the legal pages. */
export default function SiteFooter() {
  const { t } = useI18n();
  const { home, nav, common } = t;
  // Product column: Features, Templates, How it works, Pricing, FAQ.
  const productOrder = ["features", "templates", "how", "pricing", "faq"] as const;
  const productLinks = productOrder.flatMap((key) => SITE_PAGES.find((page) => page.key === key) ?? []);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand" style={{ marginBottom: "0.8rem" }}>
              <span className="brand-mark">મ</span>
              <span className="brand-name">
                MaroPrasang
                <small>મારો પ્રસંગ</small>
              </span>
            </Link>
            <p style={{ fontSize: "0.88rem", maxWidth: 300 }}>{home.footer.blurb}</p>
          </div>
          <div>
            <h4>{home.footer.product}</h4>
            {productLinks.map((page) => (
              <Link key={page.href} href={page.href}>
                {nav[page.key]}
              </Link>
            ))}
          </div>
          <div>
            <h4>{home.footer.account}</h4>
            <Link href="/login">{common.signIn}</Link>
            <Link href="/register">{home.footer.createAccount}</Link>
            <Link href="/login">{home.footer.demoAccount}</Link>
          </div>
          <div>
            <h4>{home.footer.legal}</h4>
            <Link href="/privacy">{home.footer.privacy}</Link>
            <Link href="/terms">{home.footer.terms}</Link>
          </div>
          <div>
            <h4>{home.footer.languages}</h4>
            <LanguageLinks />
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} MaroPrasang. {home.footer.rights}
          </span>
          <span>{home.footer.note}</span>
        </div>
      </div>
    </footer>
  );
}
