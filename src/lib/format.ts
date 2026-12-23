import { type Locale, t } from "../i18n";
import type { DateValue, TreeMeta } from "../types";

const numberFormats = new Map<string, Intl.NumberFormat>();

function numberFormat(locale: Locale, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const tag = locale === "fa" ? "fa-IR" : "en-US";
  const key = options ? `${tag}|${JSON.stringify(options)}` : tag;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(tag, options);
    numberFormats.set(key, format);
  }
  return format;
}

export function formatNumber(value: number, locale: Locale): string {
  return numberFormat(locale).format(value);
}

function formatDigits(value: number, locale: Locale): string {
  return numberFormat(locale, { useGrouping: false }).format(value);
}

export function eraCode(era: string | null, locale: Locale): string {
  if (!era) return "";
  if (locale !== "fa") return era;
  const key = `eraShort.${era}`;
  const label = t("fa", key);
  return label === key ? era : label;
}

export function formatDate(value: DateValue | null, locale: Locale): string {
  if (!value) return t(locale, "common.unknown");
  if (value.year === null) return value.raw || t(locale, "common.unknown");

  const parts: string[] = [];
  if (value.day !== null) parts.push(formatDigits(value.day, locale));
  if (value.month) {
    const month = value.month.slice(0, 3);
    const key = `month.${month.slice(0, 1).toUpperCase()}${month.slice(1).toLowerCase()}`;
    const label = t(locale, key);
    parts.push(label === key ? value.month : label);
  }
  parts.push(formatDigits(value.year, locale));

  const qualifier = value.estimated ? `${t(locale, "common.estimated")} ` : "";
  const era = value.era ? `${eraCode(value.era, locale)} ` : "";
  return `${qualifier}${era}${parts.join(" ")}`.trim();
}

export function formatNation(nation: string | null, locale: Locale): string {
  if (!nation) return t(locale, "nation.unknown");
  const key = `nation.${nation}`;
  const translated = t(locale, key);
  return translated === key ? nation : translated;
}

export function treeName(meta: TreeMeta, locale: Locale): string {
  return locale === "fa" ? meta.fa : meta.en;
}

export function treeDescription(meta: TreeMeta, locale: Locale): string {
  return locale === "fa" ? meta.faDesc : meta.enDesc;
}
