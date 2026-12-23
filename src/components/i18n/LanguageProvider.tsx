"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DICTS, htmlLang, LANG_COOKIE, normalizeLang, type Dict, type Lang } from "@/lib/i18n";

type I18nContextValue = {
  lang: Lang;
  /** True once the visitor has explicitly picked a language (cookie present). */
  stored: boolean;
  setLang: (lang: Lang) => void;
  t: Dict;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const ONE_YEAR = 60 * 60 * 24 * 365;

export default function LanguageProvider({
  initialLang,
  initialStored,
  children,
}: {
  initialLang: Lang;
  initialStored: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [stored, setStored] = useState(initialStored);

  // Keep state in step with the server after router.refresh() (or a full navigation).
  useEffect(() => {
    setLangState(initialLang);
    setStored(initialStored);
  }, [initialLang, initialStored]);

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      const valid = normalizeLang(next);
      if (!valid) return;
      document.cookie = `${LANG_COOKIE}=${valid}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
      document.documentElement.lang = htmlLang(valid);
      setLangState(valid);
      setStored(true);
      // Re-render server components (home page, auth layout, metadata) with the new language.
      router.refresh();
    },
    [router],
  );

  const value = useMemo<I18nContextValue>(() => ({ lang, stored, setLang, t: DICTS[lang] }), [lang, stored, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <LanguageProvider>");
  return ctx;
}
