// Applies a stored language preference before first paint, so an English
// visitor never sees the Farsi RTL layout flash.
// Storage key and values mirror LANGUAGE_KEY in src/lib/prefs.ts; this classic
// script runs before the module bundle, so it cannot import that TypeScript file.
try {
  const stored = localStorage.getItem("arda-genealogy.language");
  const locale = stored === "en" ? "en" : "fa";
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "en" ? "ltr" : "rtl";
} catch {
  // Storage can be unavailable in private modes; the Farsi default is fine.
}
