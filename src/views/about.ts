import { icon } from "../components/icons";
import { SITE } from "../config";
import { type Locale, t } from "../i18n";
import { safeHref } from "../lib/dom";
import { html, raw } from "../lib/html";

function link(href: string, label: string): string {
  const safe = safeHref(href);
  const latin = /[A-Za-z]/.test(label) && !/[\u0600-\u06ff]/.test(label);
  const text = latin
    ? html`<span lang="en" dir="ltr">${label}</span>`
    : html`<span>${label}</span>`;
  if (!safe) {
    return html`<span class="about-link">${raw(icon("external"))}${raw(text)}</span>`;
  }
  return html`<a class="about-link" href="${safe}" target="_blank" rel="noopener noreferrer">${raw(icon("external"))}${raw(text)}</a>`;
}

export function renderAbout(locale: Locale): string {
  const links = [
    link(SITE.sourceRepo, t(locale, "about.link.source")),
    link(SITE.newSourceRepo, t(locale, "about.link.newsource")),
    link(SITE.ardaEncyclopedia, t(locale, "about.link.arda")),
    link(SITE.tolkienGateway, t(locale, "about.link.tg")),
    link(SITE.encyclopediaOfArda, t(locale, "about.link.eoa")),
  ].join("");

  const repo = SITE.repoUrl
    ? link(SITE.repoUrl, SITE.repoUrl.replace(/^https?:\/\//, ""))
    : html`<p class="muted">${t(locale, "about.repoPending")}</p>`;
  const siteHref = safeHref(SITE.siteUrl);
  const site = siteHref
    ? html`<p><a class="about-link" href="${siteHref}" target="_blank" rel="noopener noreferrer">${raw(icon("external"))}<span>${SITE.siteUrl.replace(/^https?:\/\//, "")}</span></a></p>`
    : html`<p class="muted">${t(locale, "about.deploymentPending")}</p>`;

  return html`
<article class="prose-page">
  <header class="page-head">
    <p class="eyebrow">${t(locale, "nav.about")}</p>
    <h1>${t(locale, "about.title")}</h1>
    <p class="page-lead">${t(locale, "about.lead")}</p>
  </header>
  <div class="prose prose--wide">
    <section>
      <h2>${t(locale, "about.project.title")}</h2>
      <p>${t(locale, "about.project.body")}</p>
    </section>
    <section>
      <h2>${t(locale, "about.data.title")}</h2>
      <p>${t(locale, "about.data.body")}</p>
    </section>
    <section>
      <h2>${t(locale, "about.code.title")}</h2>
      <p>${t(locale, "about.code.body")}</p>
    </section>
    <section class="about-meta">
      <div>
        <h2>${t(locale, "about.repo")}</h2>
        ${raw(repo)}
      </div>
      <div>
        <h2>${t(locale, "about.deployments")}</h2>
        ${raw(site)}
      </div>
      <div>
        <h2>${t(locale, "about.license")}</h2>
        <p>${t(locale, "about.license.code")}</p>
        <p>${t(locale, "about.license.data")}</p>
      </div>
    </section>
    <section>
      <h2>${t(locale, "about.links")}</h2>
      <div class="about-links">${raw(links)}</div>
    </section>
  </div>
</article>`;
}
