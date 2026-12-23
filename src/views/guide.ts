import { type Locale, t } from "../i18n";
import { html, raw } from "../lib/html";

const sections = [
  ["search", "search.body", "search.example"],
  ["collapse", "collapse.body"],
  ["reset", "reset.body"],
  ["dates", "dates.body"],
  ["notes", "notes.body"],
  ["links", "links.body"],
  ["mobile", "mobile.body"],
  ["data", "data.body"],
  ["contribute", "contribute.body"],
] as const;

export function renderGuide(locale: Locale): string {
  const rendered = sections
    .map(([key, bodyKey, extraKey]) => {
      const extra = extraKey ? html`<p>${t(locale, `guide.${extraKey}`)}</p>` : "";
      return html`
      <section>
        <h2>${t(locale, `guide.${key}.title`)}</h2>
        <p>${t(locale, `guide.${bodyKey}`)}</p>
        ${raw(extra)}
      </section>`;
    })
    .join("");

  return html`
<article class="prose-page">
  <header class="page-head">
    <p class="eyebrow">${t(locale, "nav.guide")}</p>
    <h1>${t(locale, "guide.title")}</h1>
    <p class="page-lead">${t(locale, "guide.lead")}</p>
  </header>
  <div class="prose">
    ${raw(rendered)}
  </div>
</article>`;
}
