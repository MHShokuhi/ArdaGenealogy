import { type Locale, t } from "../i18n";
import { html } from "../lib/html";

export function renderNotFound(locale: Locale): string {
  return html`
<section class="not-found">
  <p class="eyebrow">404</p>
  <h1>${t(locale, "notfound.title")}</h1>
  <p>${t(locale, "notfound.body")}</p>
  <a class="button-link" href="#/">${t(locale, "notfound.home")}</a>
</section>`;
}
