"use client";

import { useEffect, useRef } from "react";
import { LANGUAGES, normalizeLang } from "@/lib/i18n";
import { useI18n } from "./LanguageProvider";

const LABEL: Record<string, string> = { en: "Language", gu: "ભાષા", hi: "भाषा" };

/**
 * Segmented English / ગુજરાતી / हिंदी switch.
 * `variant="dark"` is for purple backgrounds. By default the long labels collapse to short codes
 * (EN · ગુ · हिं) under 600px via CSS; `compact` shows the short codes at every width.
 */
export default function LanguageSwitcher({
  variant = "light",
  compact = false,
  className = "",
}: {
  variant?: "light" | "dark";
  compact?: boolean;
  className?: string;
}) {
  const { lang, setLang } = useI18n();

  return (
    <div
      className={`lang-switch${variant === "dark" ? " lang-switch-dark" : ""}${compact ? " lang-switch-compact" : ""}${className ? ` ${className}` : ""}`}
      role="group"
      aria-label={LABEL[lang]}
    >
      {LANGUAGES.map((item) => {
        const active = item.code === lang;
        return (
          <button
            key={item.code}
            type="button"
            lang={item.htmlLang}
            className={active ? "active" : undefined}
            aria-pressed={active}
            aria-label={item.label}
            title={item.label}
            onClick={() => {
              if (!active) setLang(item.code);
            }}
          >
            <span className="lang-full">{item.label}</span>
            <span className="lang-short" aria-hidden="true">
              {item.short}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Footer variant: the three languages as plain link-style buttons. */
export function LanguageLinks() {
  const { lang, setLang } = useI18n();
  return (
    <>
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          lang={item.htmlLang}
          className={`footer-lang${lang === item.code ? " active" : ""}`}
          aria-pressed={lang === item.code}
          onClick={() => {
            if (item.code !== lang) setLang(item.code);
          }}
        >
          {item.label}
        </button>
      ))}
    </>
  );
}

/**
 * Language suggestion for guests arriving from a WhatsApp card: the RSVP page passes the event's
 * language. When the visitor has not chosen a language yet, this applies the event language once
 * and remembers it. A previous explicit choice is always respected.
 */
export function useSuggestedLang(suggested: string | null | undefined, stored: boolean): void {
  const { setLang } = useI18n();
  const applied = useRef(false);

  useEffect(() => {
    if (applied.current || stored) return;
    const next = normalizeLang(suggested);
    if (!next) return;
    applied.current = true;
    setLang(next);
  }, [suggested, stored, setLang]);
}
