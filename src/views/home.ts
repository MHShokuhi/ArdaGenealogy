import { icon, treeSigil } from "../components/icons";
import { renderSearchBox } from "../components/search";
import { type Locale, t, tCount } from "../i18n";
import { formatNumber } from "../lib/format";
import { html, raw } from "../lib/html";
import type { Manifest } from "../types";

export function renderHome(manifest: Manifest, locale: Locale): string {
  const number = (value: number) => formatNumber(value, locale);

  const cards = manifest.trees
    .map((tree) => {
      const combinedHint = tree.combined
        ? html`<span class="tree-combined-hint">${t(locale, "home.card.combinedHint")}</span>`
        : "";
      return html`
      <a class="tree-card tree-card--${tree.theme}${tree.combined ? " tree-card--combined" : ""}" href="#/tree/${tree.id}" aria-label="${locale === "fa" ? tree.fa : tree.en}">
        <span class="tree-card-top">
          <span class="tree-sigil">${raw(treeSigil(tree.theme))}</span>
          <span class="tree-count">${tCount(locale, "home.card.people", tree.stats.people, { count: number(tree.stats.people) })}</span>
        </span>
        <div class="tree-card-body">
          <h3>${locale === "fa" ? tree.fa : tree.en}</h3>
          <span class="tree-desc">${locale === "fa" ? tree.faDesc : tree.enDesc}</span>
          ${raw(combinedHint)}
        </div>
        <span class="tree-cta">${tree.combined ? t(locale, "home.card.combined") : t(locale, "home.card.open")}<span class="cta-arrow" aria-hidden="true">${raw(icon("chevron"))}</span></span>
      </a>`;
    })
    .join("");

  return html`
<section class="hero">
  <div class="hero-inner">
    <p class="eyebrow">${t(locale, "home.eyebrow")}</p>
    <h1 class="hero-title">${t(locale, "site.name")}</h1>
    <p class="hero-lead">${t(locale, "home.lead")}</p>
    ${raw(
      renderSearchBox({
        id: "home-search",
        scope: "global",
        locale,
        label: t(locale, "home.search.label"),
        placeholder: t(locale, "home.search.placeholder"),
        hint: t(locale, "home.search.hint"),
      }),
    )}
    <dl class="hero-facts">
      <div><dt>${t(locale, "home.facts.people")}</dt><dd>${number(manifest.totals.people)}</dd></div>
      <div><dt>${t(locale, "home.facts.families")}</dt><dd>${number(manifest.totals.families)}</dd></div>
    </dl>
  </div>
</section>

<section class="tree-section" aria-labelledby="trees-heading">
  <div class="section-heading">
    <h2 id="trees-heading">${t(locale, "home.trees.title")}</h2>
    <p>${t(locale, "home.trees.lead")}</p>
  </div>
  <div class="tree-grid">
    ${raw(cards)}
  </div>
</section>`;
}
