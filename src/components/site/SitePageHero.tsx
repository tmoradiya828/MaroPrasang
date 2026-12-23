import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { href: string; label: string };

/**
 * Shared purple hero for the standalone marketing pages (/features, /pricing, …).
 * Shows a breadcrumb back to the home page, the page headline, a lead line and optional actions.
 */
export default function SitePageHero({
  title,
  current,
  lead,
  crumbs,
  actions,
}: {
  title: string;
  /** Short name used in the breadcrumb (defaults to the headline). */
  current?: string;
  lead: string;
  crumbs: Crumb[];
  actions?: ReactNode;
}) {
  const trail: Crumb[] = [...crumbs, { href: "", label: current ?? title }];
  return (
    <section className="page-hero">
      <div className="container">
        <nav className="page-crumb" aria-label="Breadcrumb">
          {trail.map((crumb, index) => {
            const last = index === trail.length - 1;
            return (
              <span key={`${crumb.href}-${index}`} className="page-crumb-item">
                {index > 0 ? (
                  <span className="page-crumb-sep" aria-hidden="true">
                    ›
                  </span>
                ) : null}
                {last ? (
                  <span className="page-crumb-current" aria-current="page">
                    {crumb.label}
                  </span>
                ) : (
                  <Link href={crumb.href}>{crumb.label}</Link>
                )}
              </span>
            );
          })}
        </nav>
        <h1>{title}</h1>
        <p className="page-hero-lead">{lead}</p>
        {actions ? <div className="page-hero-actions">{actions}</div> : null}
      </div>
    </section>
  );
}
