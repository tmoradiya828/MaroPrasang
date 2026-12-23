import Link from "next/link";
import type { ReactNode } from "react";
import Toaster from "@/components/ui/Toaster";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { DICTS } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const { lang } = await getServerLang();
  const { auth } = DICTS[lang];

  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <Link href="/" className="brand">
          <span className="brand-mark">મ</span>
          <span className="brand-name">
            MaroPrasang
            <small>મારો પ્રસંગ</small>
          </span>
        </Link>
        <div>
          <h2>
            {auth.sideHeadlineA}
            <br />
            <em>{auth.sideHeadlineEm}</em>
          </h2>
          <p style={{ maxWidth: 420 }}>{auth.sideLead}</p>
        </div>
        <div className="stack-sm">
          {auth.sideCards.map((card) => (
            <div className="side-card" key={card.strong}>
              <strong>{card.strong}</strong>
              {card.body}
            </div>
          ))}
        </div>
      </aside>
      <main className="auth-main">
        <LanguageSwitcher className="auth-lang" />
        <Link href="/" className="brand auth-mobile-brand">
          <span className="brand-mark">મ</span>
          <span className="brand-name">
            MaroPrasang
            <small>મારો પ્રસંગ</small>
          </span>
        </Link>
        {children}
      </main>
      <Toaster />
    </div>
  );
}
