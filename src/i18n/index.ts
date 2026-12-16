// On-screen text in English and Arabic.
import ar from "./ar.json";
import en from "./en.json";

export type Language = "en" | "ar";
export type TextKey = keyof typeof en;

const DICTIONARIES: Record<Language, Record<string, string>> = { en, ar };

let current: Language = "en";

export function getLanguage(): Language {
  return current;
}

/** Switches the text language and the page direction (Arabic reads right to left). */
export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

/**
 * Returns the text for a key, filling in {placeholders}: t("minutesShort", { n: 5 }) → "5 min".
 *
 * Numbers can need a different word form. In Arabic, 3–10 minutes is "دقائق" but 11 and
 * more is "دقيقة". When `n` is a number, a key like "minutesRemaining_few" is used if it
 * exists, following the language's plural rules. Digits always stay 0–9.
 */
export function t(key: TextKey, vars: Record<string, string | number> = {}, language: Language = current): string {
  const dict = DICTIONARIES[language];
  let text = dict[key] ?? en[key];
  if (typeof vars.n === "number") {
    const form = new Intl.PluralRules(language).select(vars.n);
    text = dict[`${key}_${form}`] ?? text;
  }
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}
