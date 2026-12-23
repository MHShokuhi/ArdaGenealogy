import { DEFAULT_LOCALE, isLocale, type Locale } from "../i18n";

const LANGUAGE_KEY = "arda-genealogy.language";

export function readLocale(): Locale {
  try {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Storage can be unavailable in private modes; the default is enough.
  }
  return DEFAULT_LOCALE;
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, locale);
  } catch {
    // Ignore storage failures.
  }
}
