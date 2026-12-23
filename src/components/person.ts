import { type Locale, t } from "../i18n";
import { safeHref } from "../lib/dom";
import { formatDate, formatNation } from "../lib/format";
import { html, raw } from "../lib/html";
import type { DateValue, Person, TreeData } from "../types";
import { icon } from "./icons";

function dateValue(value: DateValue | null, locale: Locale): string {
  return html`<bdi class="date-value">${formatDate(value, locale)}</bdi>`;
}

function placeValue(
  value: string,
  valueFa: string | undefined,
  url: string | undefined,
  locale: Locale,
): string {
  const content =
    locale === "fa" && valueFa
      ? html`${valueFa} <span class="place-original" lang="en" dir="ltr">${value}</span>`
      : html`<bdi lang="en">${value}</bdi>`;
  const href = safeHref(url);
  return href
    ? html`<a class="place-link" href="${href}" target="_blank" rel="noopener noreferrer">${raw(content)}</a>`
    : content;
}

export function personChip(key: string, tree: TreeData, locale: Locale, extraClass = ""): string {
  const person = tree.people[key];
  if (!person) return "";
  const persianName = locale === "fa" ? person.nameFa : undefined;
  const name = persianName ?? person.name;
  const nameHtml = persianName ? html`${persianName}` : html`<bdi lang="en">${name}</bdi>`;
  return html`<button type="button" class="person-chip${extraClass ? ` ${extraClass}` : ""}" data-person-target="${key}"><span class="chip-name">${raw(nameHtml)}</span></button>`;
}

function relation(labelKey: string, keys: string[], tree: TreeData, locale: Locale): string {
  if (keys.length === 0) return "";
  return html`
<div class="relation">
  <span class="relation-label">${t(locale, labelKey)}</span>
  <div class="chips">${keys.map((key) => raw(personChip(key, tree, locale)))}</div>
</div>`;
}

function notesBlock(person: Person, tree: TreeData, locale: Locale): string {
  const notes = person.noteIds.map((id) => tree.notes[id]).filter((note) => note !== undefined);
  if (notes.length === 0) return "";
  const renderedNotes = notes
    .map((note) => {
      const sources =
        note.sources.length > 0
          ? html`<p class="note-sources">${t(locale, "common.source")}: ${raw(
              note.sources
                .map((source) => {
                  const href = safeHref(source.url);
                  return href
                    ? html`<a href="${href}" target="_blank" rel="noopener noreferrer"><bdi lang="en">${source.label}</bdi></a>`
                    : html`<span><bdi lang="en">${source.label}</bdi></span>`;
                })
                .join(" · "),
            )}</p>`
          : "";
      return html`
      <div class="lineage-note">
        <p>${locale === "fa" ? note.fa : note.en}</p>
        ${raw(sources)}
      </div>`;
    })
    .join("");
  return html`
<details class="lineage-notes">
  <summary>${raw(icon("note"))}<span>${t(locale, "person.notes")}</span><span class="note-count">${notes.length}</span></summary>
  <div class="lineage-notes-body">
    ${raw(renderedNotes)}
  </div>
</details>`;
}

export function personCard(person: Person, tree: TreeData, locale: Locale): string {
  const bodyId = `pbody-${person.key}`;
  const persian = locale === "fa" ? person.nameFa : undefined;
  const secondaryNames =
    locale === "fa" && person.nameFa ? [person.name, ...person.aliases] : person.aliases;
  const nameMissing = locale === "fa" && !person.nameFa && !person.unnamed;
  const facts: string[] = [];
  if (person.birth) {
    facts.push(
      html`<div><dt>${t(locale, "person.born")}</dt><dd>${raw(dateValue(person.birth, locale))}</dd></div>`,
    );
  }
  if (person.death) {
    facts.push(
      html`<div><dt>${t(locale, "person.died")}</dt><dd>${raw(dateValue(person.death, locale))}</dd></div>`,
    );
  }
  if (person.birthPlace) {
    facts.push(
      html`<div><dt>${t(locale, "person.birthPlace")}</dt><dd>${raw(placeValue(person.birthPlace, person.birthPlaceFa, person.birthPlaceUrl, locale))}</dd></div>`,
    );
  }
  if (person.deathPlace) {
    facts.push(
      html`<div><dt>${t(locale, "person.deathPlace")}</dt><dd>${raw(placeValue(person.deathPlace, person.deathPlaceFa, person.deathPlaceUrl, locale))}</dd></div>`,
    );
  }
  facts.push(
    html`<div><dt>${t(locale, "person.nation")}</dt><dd><span class="nation-chip">${formatNation(person.nation, locale)}</span></dd></div>`,
  );

  const relations =
    [
      relation("person.parents", person.parents, tree, locale),
      relation("person.spouses", person.spouses, tree, locale),
      relation("person.children", person.children, tree, locale),
    ].join("") || html`<p class="muted small">${t(locale, "person.noRelations")}</p>`;

  const nameHtml = persian
    ? html`${persian}`
    : html`<bdi lang="en"${raw(
        nameMissing ? html` class="name-pending" title="${t(locale, "person.namePending")}"` : "",
      )}>${person.name}${nameMissing ? raw(html`<span class="sr-only"> (${t(locale, "person.namePending")})</span>`) : ""}</bdi>`;
  const unnamedBadge = person.unnamed
    ? html`<span class="badge badge-question" title="${t(locale, "person.unnamed")}"><span aria-hidden="true">?</span><span class="sr-only">${t(locale, "person.unnamed")}</span></span>`
    : "";
  const noteBadge =
    person.noteIds.length > 0
      ? html`<span class="badge badge-note" title="${t(locale, "common.notes")}">${raw(icon("note"))}${person.noteIds.length}<span class="sr-only"> ${t(locale, "common.notes")}</span></span>`
      : "";
  const aliasesHtml =
    secondaryNames.length > 0
      ? html`<p class="person-aliases person-secondary"><bdi lang="en" dir="ltr">${secondaryNames.join(" · ")}</bdi></p>`
      : "";
  const titleHtml = person.title
    ? html`<p class="person-title person-secondary"><bdi lang="en">${person.title}</bdi></p>`
    : "";
  const ardaHref = safeHref(person.ardaUrl);
  const ardaHtml = ardaHref
    ? html`<a class="arda-link" href="${ardaHref}" target="_blank" rel="noopener noreferrer">${raw(icon("external"))}<span>${t(locale, "person.arda")}</span></a>`
    : html`<span class="arda-link is-missing">${raw(icon("link"))}<span>${t(locale, "person.ardaMissing")}</span></span>`;

  return html`
<article class="person-card" id="p-${person.key}" data-person-key="${person.key}" data-collapsible>
  <header class="person-head">
    <div class="person-heading">
      <h4 class="person-name">
        ${raw(nameHtml)}
        ${raw(unnamedBadge)}
        ${raw(noteBadge)}
      </h4>
      ${raw(aliasesHtml)}
      ${raw(titleHtml)}
    </div>
    <button
      type="button"
      class="collapse-toggle card-toggle"
      data-collapse-toggle
      aria-expanded="true"
      aria-controls="${bodyId}"
      aria-label="${t(locale, "person.collapse")}"
      data-label-open="${t(locale, "person.expand")}"
      data-label-close="${t(locale, "person.collapse")}"
      title="${t(locale, "person.collapse")}"
    >${raw(icon("chevron"))}</button>
  </header>
  <div class="person-body" id="${bodyId}">
    <dl class="person-facts">${raw(facts.join(""))}</dl>
    <div class="person-relations">
      ${raw(relations)}
    </div>
    <div class="person-links">
      ${raw(ardaHtml)}
    </div>
    ${raw(notesBlock(person, tree, locale))}
  </div>
</article>`;
}
