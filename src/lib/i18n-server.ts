import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, normalizeLang, type Lang } from "./i18n";

export type ServerLang = { lang: Lang; stored: boolean };

/** Reads the visitor's language choice from the `mp_lang` cookie (falls back to English). */
export async function getServerLang(): Promise<ServerLang> {
  const store = await cookies();
  const lang = normalizeLang(store.get(LANG_COOKIE)?.value);
  return { lang: lang ?? DEFAULT_LANG, stored: lang !== null };
}
