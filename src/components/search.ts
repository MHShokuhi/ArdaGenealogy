import { type Locale, t } from "../i18n";
import { html, raw } from "../lib/html";
import { icon } from "./icons";

export interface SearchBoxOptions {
  id: string;
  scope: "global" | "tree";
  locale: Locale;
  label: string;
  placeholder: string;
  hint: string;
}

export function renderSearchBox({
  id,
  scope,
  locale,
  label,
  placeholder,
  hint,
}: SearchBoxOptions): string {
  return html`
<div class="search-block" role="search" data-search-root data-search-id="${id}" data-search-scope="${scope}">
  <label class="search-label" for="${id}" id="${id}-label">${label}</label>
  <div class="search-field">
    ${raw(icon("search", "search-icon"))}
    <input
      id="${id}"
      name="q"
      class="search-input"
      type="search"
      role="combobox"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-expanded="false"
      maxlength="120"
      aria-controls="${id}-results"
      aria-labelledby="${id}-label"
      aria-describedby="${id}-hint"
      autocomplete="off"
      spellcheck="false"
      placeholder="${placeholder}"
      data-search-input
    />
    <button type="button" class="search-clear" data-search-clear hidden aria-label="${t(locale, "search.clear")}">
      ${raw(icon("close"))}
    </button>
  </div>
  <p class="search-hint" id="${id}-hint">${hint}</p>
  <div class="search-results" id="${id}-results" hidden></div>
  <p class="sr-only" id="${id}-status" role="status"></p>
</div>`;
}
