import type { Locale } from "@cartel/shared";

export type I18nRecord = Partial<Record<Locale, string>>;

export function pickLang(obj: I18nRecord | undefined | null, lang: Locale, fallback: Locale = "fr"): string {
  if (!obj) return "";
  return obj[lang]?.trim() || obj[fallback]?.trim() || obj.fr?.trim() || obj.en?.trim() || obj.ar?.trim() || "";
}
