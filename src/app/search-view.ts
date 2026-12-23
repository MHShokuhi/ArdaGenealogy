import { t, tCount } from "../i18n";
import { formatDate, formatNumber } from "../lib/format";
import { html, raw } from "../lib/html";
import type { SearchablePerson } from "../lib/search";
import type { TreeId } from "../types";
import { state } from "./state";

function treeLabel(tree: TreeId): string {
  const meta = state.manifest?.trees.find((item) => item.id === tree);
  if (!meta) return tree;
  return state.locale === "fa" ? meta.fa : meta.en;
}

export function countLabel(shown: number, total: number): string {
  return total > shown
    ? t(state.locale, "search.showingFirst", {
        shown: formatNumber(shown, state.locale),
        total: formatNumber(total, state.locale),
      })
    : tCount(state.locale, "search.resultCount", shown, {
        count: formatNumber(shown, state.locale),
      });
}

export function renderResults(
  id: string,
  items: SearchablePerson[],
  showTree: boolean,
  total = items.length,
): string {
  if (items.length === 0) {
    return html`<p class="search-empty">${t(state.locale, "search.noResults")}</p>`;
  }
  const count = countLabel(items.length, total);
  const rows = items.map((item, index) => {
    const tree =
      showTree && item.tree
        ? html`<span class="result-tree">${treeLabel(item.tree as TreeId)}</span>`
        : "";
    const metaParts = [item.title, item.birth ? formatDate(item.birth, state.locale) : null].filter(
      (part): part is string => Boolean(part),
    );
    const persian = state.locale === "fa" && item.nameFa;
    const nameHtml = persian
      ? html`<span class="result-name">${item.nameFa}</span>`
      : html`<span class="result-name"><bdi lang="en">${item.name}</bdi></span>`;
    const metaHtml =
      metaParts.length > 0
        ? html`<span class="result-meta">${raw(metaParts.map((part) => html`<bdi>${part}</bdi>`).join(" · "))}</span>`
        : "";
    return html`<li id="${id}-result-${index}" class="search-result" role="option" aria-selected="false" tabindex="-1" data-result-index="${index}">
        ${raw(nameHtml)}
        ${raw(tree)}
        ${raw(metaHtml)}
      </li>`;
  });
  return html`
<p class="search-result-count">${count}</p>
<ul class="search-result-list" id="${id}-listbox" role="listbox" aria-labelledby="${id}-label">
  ${rows.map((row) => raw(row))}
</ul>
<p class="search-keyboard-hint">${t(state.locale, "search.keyboard")}</p>`;
}
