import { icon } from "../components/icons";
import { SITE } from "../config";
import { type Locale, t } from "../i18n";
import footerLogo from "../img/footer-logo.png";
import { html, raw } from "../lib/html";

export type NavKey = "home" | "guide" | "about" | "tree";

export interface LayoutOptions {
  locale: Locale;
  active: NavKey;
  content: string;
}

function navItem(
  locale: Locale,
  active: NavKey,
  key: "home" | "guide" | "about",
  href: string,
  iconName: "home" | "book" | "info",
): string {
  const isActive = active === key;
  return html`<a class="nav-link${isActive ? " is-active" : ""}" href="${href}" aria-label="${t(locale, `nav.${key}`)}"${
    active === key ? raw(' aria-current="page"') : ""
  }>${raw(icon(iconName))}<span>${t(locale, `nav.${key}`)}</span></a>`;
}

export function renderLayout({ locale, active, content }: LayoutOptions): string {
  return html`
<a class="skip-link" href="#main" data-skip-link>${t(locale, "nav.skip")}</a>
<header class="site-header">
  <div class="site-header-inner">
    <a class="brand" href="#/" aria-label="${t(locale, "site.name")}">
      <span class="brand-mark" aria-hidden="true">${raw(icon("tree"))}</span>
      <span class="brand-text">
        <span class="brand-name">${t(locale, "site.name")}</span>
        <span class="brand-sub">${t(locale, "site.tagline")}</span>
      </span>
    </a>
    <nav class="site-nav" aria-label="${t(locale, "nav.menu")}">
      ${raw(navItem(locale, active, "home", "#/", "home"))}
      ${raw(navItem(locale, active, "guide", "#/guide", "book"))}
      ${raw(navItem(locale, active, "about", "#/about", "info"))}
    </nav>
    <div class="lang-switch" role="group" aria-label="${t(locale, "lang.switch")}">
      <button type="button" class="lang-button${locale === "fa" ? " is-active" : ""}" data-locale="fa" aria-pressed="${locale === "fa"}"><span lang="fa">${t(locale, "lang.fa")}</span></button>
      <button type="button" class="lang-button${locale === "en" ? " is-active" : ""}" data-locale="en" aria-pressed="${locale === "en"}"><span lang="en">${t(locale, "lang.en")}</span></button>
    </div>
  </div>
</header>
<main id="main" class="site-main" tabindex="-1">
  ${raw(content)}
</main>
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <span class="footer-title">${t(locale, "site.name")}</span>
      <p>${t(locale, "footer.credit")}</p>
      <p class="muted">${t(locale, "footer.built")}</p>
    </div>
    <div class="footer-links">
      <span class="footer-heading">${t(locale, "footer.sources")}</span>
      <a href="${SITE.sourceRepo}" target="_blank" rel="noopener noreferrer"><span lang="en" dir="ltr">Middle-earth Genealogy Project</span></a>
      <a href="${SITE.arda}" target="_blank" rel="noopener noreferrer"><span lang="en" dir="ltr">arda.ir</span></a>
      <a href="${SITE.tolkienGateway}" target="_blank" rel="noopener noreferrer"><span lang="en" dir="ltr">Tolkien Gateway</span></a>
      <a href="${SITE.encyclopediaOfArda}" target="_blank" rel="noopener noreferrer"><span lang="en" dir="ltr">The Encyclopedia of Arda</span></a>
    </div>
    <div class="footer-links">
      <span class="footer-heading">${t(locale, "nav.menu")}</span>
      <a href="#/">${t(locale, "nav.home")}</a>
      <a href="#/guide">${t(locale, "footer.guide")}</a>
      <a href="#/about">${t(locale, "footer.about")}</a>
    </div>
  </div>
  <div class="footer-logo">
    <a href="${SITE.arda}" target="_blank" rel="noopener noreferrer" aria-label="arda.ir">
      <img src="${footerLogo}" width="66" height="66" alt="${t(locale, "site.name")}" loading="lazy" />
    </a>
  </div>
  <button type="button" class="to-top" data-action="to-top" aria-label="${t(locale, "common.toTop")}" title="${t(locale, "common.toTop")}">${raw(icon("arrowUp"))}</button>
</footer>`;
}
