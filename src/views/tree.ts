import { ERA_ORDER } from "../../shared/eras.mjs";
import { icon, treeSigil } from "../components/icons";
import { personCard, personChip } from "../components/person";
import { renderSearchBox } from "../components/search";
import { type Locale, t, tCount, tHtml } from "../i18n";
import { eraCode, formatNumber, treeDescription, treeName } from "../lib/format";
import { html, raw } from "../lib/html";
import type { Component, FamilyGroup, Generation, TreeData } from "../types";

function card(key: string, tree: TreeData, locale: Locale): string {
  const person = tree.people[key];
  return person ? personCard(person, tree, locale) : "";
}

function collapseButton(controls: string, openLabel: string, closeLabel: string): string {
  return html`<button
    type="button"
    class="collapse-toggle"
    data-collapse-toggle
    aria-expanded="true"
    aria-controls="${controls}"
    aria-label="${closeLabel}"
    data-label-open="${openLabel}"
    data-label-close="${closeLabel}"
    title="${closeLabel}"
  >${raw(icon("chevron"))}</button>`;
}

function generationJump(components: Component[], locale: Locale): string {
  const groups = components
    .filter((component) => component.generations.length > 0)
    .map((component) => {
      const options = component.generations.map((generation) => {
        const count = generation.groups.reduce((sum, group) => sum + group.childKeys.length, 0);
        return html`<option value="gen-${component.id}-${generation.index}">${t(locale, "tree.generation", { n: formatNumber(generation.index + 1, locale) })} (${formatNumber(count, locale)})</option>`;
      });
      return html`
    <optgroup label="${locale === "fa" ? component.fa : component.en}">
      ${options.map((option) => raw(option))}
    </optgroup>`;
    })
    .join("");

  return html`
<label class="generation-jump">
  <span>${t(locale, "tree.generationJump")}</span>
  <select data-generation-jump>
    <option value="">${t(locale, "tree.generationJumpHint")}</option>
    ${raw(groups)}
  </select>
</label>`;
}

function renderGroup(group: FamilyGroup, tree: TreeData, locale: Locale): string {
  const names =
    group.parentKeys.length > 0
      ? group.parentKeys
          .map((key) => raw(personChip(key, tree, locale, "is-parent")))
          .join(` ${t(locale, "common.and")} `)
      : "";
  const label =
    group.familyKey === null
      ? html`${t(locale, "tree.group.roots")}`
      : group.unknownParents
        ? html`${t(locale, "tree.group.unknown")}`
        : html`${tHtml(locale, "tree.group.parents", { names: raw(names) })}`;

  return html`
<article class="family-group" data-collapsible>
  <header class="family-head">
    <div class="family-title">
      <span class="family-label">${raw(label)}</span>
      <span class="family-count">${tCount(locale, "tree.group.children", group.childKeys.length, { count: formatNumber(group.childKeys.length, locale) })}</span>
    </div>
    ${raw(
      collapseButton(
        `group-${group.id}`,
        t(locale, "tree.group.open"),
        t(locale, "tree.group.close"),
      ),
    )}
  </header>
  <div class="family-body person-grid" id="group-${group.id}">
    ${group.childKeys.map((key) => raw(card(key, tree, locale)))}
  </div>
</article>`;
}

function renderGeneration(
  generation: Generation,
  component: Component,
  tree: TreeData,
  locale: Locale,
): string {
  const count = generation.groups.reduce((sum, group) => sum + group.childKeys.length, 0);
  const id = `gen-${component.id}-${generation.index}`;
  return html`
<section class="generation" id="${id}" data-collapsible>
  <header class="generation-head">
    <span class="generation-number">${formatNumber(generation.index + 1, locale)}</span>
    <h3>${t(locale, "tree.generation", { n: formatNumber(generation.index + 1, locale) })}</h3>
    <span class="generation-count">${tCount(locale, "tree.generation.count", count, { count: formatNumber(count, locale) })}</span>
    ${raw(collapseButton(`${id}-body`, t(locale, "common.open"), t(locale, "common.close")))}
  </header>
  <div class="generation-body" id="${id}-body">
    ${generation.groups.map((group) => raw(renderGroup(group, tree, locale)))}
  </div>
</section>`;
}

function renderComponent(component: Component, tree: TreeData, locale: Locale): string {
  return html`
<section class="component" aria-labelledby="comp-${component.id}">
  <header class="component-head">
    <span class="component-kicker">${t(locale, "tree.component")}</span>
    <h2 id="comp-${component.id}">${locale === "fa" ? component.fa : component.en}</h2>
    <span class="component-meta">${formatNumber(component.size, locale)} ${t(locale, "common.people")} · ${formatNumber(component.generations.length, locale)} ${t(locale, "common.generations")}</span>
  </header>
  ${component.generations.map((generation) => raw(renderGeneration(generation, component, tree, locale)))}
</section>`;
}

function renderFragments(components: Component[], tree: TreeData, locale: Locale): string {
  if (components.length === 0) return "";
  const rendered = components
    .map((component) => {
      const keys = component.generations.flatMap((generation) =>
        generation.groups.flatMap((group) => group.childKeys),
      );
      const head =
        component.size > 1
          ? html`<header class="fragment-head">
          <h3>${locale === "fa" ? component.fa : component.en}</h3>
          <span>${formatNumber(component.size, locale)}</span>
        </header>`
          : "";
      return html`
      <div class="fragment${component.size === 1 ? " fragment--single" : ""}">
        ${raw(head)}
        <div class="person-grid person-grid--compact">
          ${keys.map((key) => raw(card(key, tree, locale)))}
        </div>
      </div>`;
    })
    .join("");
  return html`
<section class="fragments" aria-labelledby="fragments-heading">
  <div class="section-heading section-heading--small">
    <h2 id="fragments-heading">${t(locale, "tree.fragments")}</h2>
    <p>${t(locale, "tree.fragments.lead")}</p>
  </div>
  <div class="fragment-grid">
    ${raw(rendered)}
  </div>
</section>`;
}

function statItem(value: string, label: string): string {
  return html`<li><span class="stat-value">${value}</span><span class="stat-label">${label}</span></li>`;
}

export function renderTreePage(tree: TreeData, locale: Locale): string {
  const name = treeName(tree.meta, locale);
  const mainComponents = tree.components.filter((component) => component.size >= 3);
  const fragments = tree.components.filter((component) => component.size < 3);
  const stats = [
    statItem(formatNumber(tree.stats.people, locale), t(locale, "tree.stats.people")),
    statItem(formatNumber(tree.stats.families, locale), t(locale, "tree.stats.families")),
    statItem(formatNumber(tree.stats.generations, locale), t(locale, "tree.stats.generations")),
    statItem(formatNumber(tree.stats.components, locale), t(locale, "tree.stats.branches")),
  ];
  if (tree.stats.ardaLinks > 0) {
    stats.push(statItem(formatNumber(tree.stats.ardaLinks, locale), t(locale, "tree.stats.links")));
  }
  if (tree.stats.notedPeople > 0) {
    stats.push(
      statItem(formatNumber(tree.stats.notedPeople, locale), t(locale, "tree.stats.notes")),
    );
  }

  const legend = ERA_ORDER.filter((era) => tree.stats.eras.includes(era))
    .map(
      (era) =>
        html`<li><span class="era-code">${eraCode(era, locale)}</span> ${t(locale, `era.${era}`)}</li>`,
    )
    .join("");
  const legendBlock =
    legend === ""
      ? ""
      : html`<details class="legend">
  <summary>${t(locale, "tree.legend.title")}</summary>
  <ul class="era-legend">
    ${raw(legend)}
  </ul>
</details>`;

  return html`
<header class="tree-hero">
  <a class="back-link" href="#/">${raw(icon("chevron", "back-chevron"))}<span>${t(locale, "tree.back")}</span></a>
  <div class="tree-hero-title">
    <span class="tree-hero-sigil">${raw(treeSigil(tree.meta.theme))}</span>
    <h1>${name}</h1>
  </div>
  <p class="tree-hero-lead">${treeDescription(tree.meta, locale)}</p>
  <ul class="stat-strip">
    ${raw(stats.join("\n    "))}
  </ul>
</header>

<div class="tree-toolbar">
  <div class="toolbar-search">
    ${raw(
      renderSearchBox({
        id: "tree-search",
        scope: "tree",
        locale,
        label: t(locale, "tree.search.label", { tree: name }),
        placeholder: t(locale, "tree.search.placeholder"),
        hint: t(locale, "tree.search.hint", { tree: name }),
      }),
    )}
  </div>
  <div class="toolbar-actions">
    <button type="button" class="tool-button" data-action="expand-all" aria-label="${t(locale, "tree.toolbar.expand")}">${raw(icon("expand"))}<span>${t(locale, "tree.toolbar.expand")}</span></button>
    <button type="button" class="tool-button" data-action="collapse-all" aria-label="${t(locale, "tree.toolbar.collapse")}">${raw(icon("collapse"))}<span>${t(locale, "tree.toolbar.collapse")}</span></button>
    <button type="button" class="tool-button tool-button--primary" data-action="reset" aria-label="${t(locale, "tree.toolbar.reset")}" title="${t(locale, "tree.toolbar.resetHint")}">${raw(icon("reset"))}<span>${t(locale, "tree.toolbar.reset")}</span></button>
    ${raw(generationJump(mainComponents, locale))}
  </div>
</div>

<button type="button" class="to-top" data-action="to-top" aria-label="${t(locale, "common.toTop")}" title="${t(locale, "common.toTop")}">${raw(icon("arrowUp"))}</button>

${raw(legendBlock)}

<section class="genealogy" id="genealogy" aria-label="${name}">
  <div class="genealogy-top" id="genealogy-top" tabindex="-1"></div>
  ${mainComponents.map((component) => raw(renderComponent(component, tree, locale)))}
  ${raw(renderFragments(fragments, tree, locale))}
</section>`;
}
