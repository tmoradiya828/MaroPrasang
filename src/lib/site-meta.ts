import type { Metadata } from "next";

/**
 * Metadata for a standalone marketing page. The root layout appends "· MaroPrasang"
 * to child titles, so `title` is the plain page name.
 */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} · MaroPrasang`, description },
  };
}

/** Public routes of the marketing pages, in the order they appear in the header. */
export const SITE_PAGES = [
  { href: "/features", key: "features", icon: "✦" },
  { href: "/invitation-templates", key: "templates", icon: "▦" },
  { href: "/how-it-works", key: "how", icon: "➤" },
  { href: "/pricing", key: "pricing", icon: "◆" },
  { href: "/faq", key: "faq", icon: "ⓘ" },
] as const;

export type SitePageKey = (typeof SITE_PAGES)[number]["key"];
