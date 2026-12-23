"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { SITE_PAGES } from "@/lib/site-meta";

/**
 * Marketing header shared by the home page and every standalone marketing page.
 * On phones / tablets (≤1024px) the inline links collapse into a slide-in drawer opened
 * from a ☰ button, matching the app workspace menu.
 */
export default function SiteHeader() {
  const { t } = useI18n();
  const { nav, common, shell } = t;
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    const desktop = window.matchMedia("(min-width: 1025px)");
    function onGrow(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onGrow);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onGrow);
    };
  }, [open]);

  return (
    <>
      <header className="site-header">
        <div className="container">
          <nav className="site-nav" aria-label={nav.main}>
            <Link href="/" className="brand">
              <span className="brand-mark">મ</span>
              <span className="brand-name">
                MaroPrasang
                <small>મારો પ્રસંગ</small>
              </span>
            </Link>
            <div className="site-links">
              {SITE_PAGES.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={pathname === link.href ? "active" : undefined}
                  aria-current={pathname === link.href ? "page" : undefined}
                >
                  {nav[link.key]}
                </Link>
              ))}
            </div>
            <LanguageSwitcher className="nav-lang" />
            <button
              type="button"
              className="menu-btn site-menu-btn"
              aria-label={shell.openMenu}
              aria-controls="site-drawer"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              <span aria-hidden="true">☰</span>
            </button>
            <div className="row tight nav-cta">
              <Link href="/login" className="btn btn-outline btn-sm">
                {common.signIn}
              </Link>
              <Link href="/register" className="btn btn-gold btn-sm">
                {common.startFree}
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <aside id="site-drawer" className={`site-drawer ${open ? "open" : ""}`} aria-label={nav.main} aria-hidden={!open}>
        <div className="side-head">
          <Link href="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark">મ</span>
            <span className="brand-name">
              MaroPrasang
              <small>મારો પ્રસંગ</small>
            </span>
          </Link>
          <button type="button" className="side-close" aria-label={shell.closeMenu} onClick={() => setOpen(false)}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="side-label">{nav.main}</div>
        {SITE_PAGES.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`side-link${pathname === link.href ? " active" : ""}`}
            aria-current={pathname === link.href ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            <span className="ico" aria-hidden="true">
              {link.icon}
            </span>
            {nav[link.key]}
          </Link>
        ))}
        <div className="site-drawer-cta">
          <Link href="/login" className="btn btn-white btn-block" onClick={() => setOpen(false)}>
            {common.signIn}
          </Link>
          <Link href="/register" className="btn btn-gold btn-block" onClick={() => setOpen(false)}>
            {common.startFree}
          </Link>
        </div>
        <div className="side-foot">{t.common.brandTagline}</div>
      </aside>
      {open ? <div className="nav-scrim" aria-hidden="true" onClick={() => setOpen(false)} /> : null}
    </>
  );
}
