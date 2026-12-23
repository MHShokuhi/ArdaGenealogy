import { loadSearchIndex } from "../data";
import { t } from "../i18n";
import { escapeHtml } from "../lib/dom";
import { routeHash } from "../lib/router";
import { type SearchablePerson, searchPeople } from "../lib/search";
import { scrollToPerson } from "./focus";
import { countLabel, renderResults } from "./search-view";
import { getRoot, state } from "./state";

const SEARCH_DELAY = 120;
const searchTimers = new WeakMap<HTMLInputElement, number>();

function cancelSearch(input: HTMLInputElement): void {
  const pending = searchTimers.get(input);
  if (pending === undefined) return;
  window.clearTimeout(pending);
  searchTimers.delete(input);
}

export function scheduleSearch(input: HTMLInputElement): void {
  cancelSearch(input);
  if (input.value.trim() === "") {
    const id = input.closest<HTMLElement>("[data-search-root]")?.dataset.searchId;
    if (id) closeSearch(id);
    return;
  }
  searchTimers.set(
    input,
    window.setTimeout(() => {
      searchTimers.delete(input);
      void handleSearchInput(input);
    }, SEARCH_DELAY),
  );
}

function flushSearch(input: HTMLInputElement): Promise<void> | undefined {
  if (searchTimers.get(input) === undefined) return undefined;
  cancelSearch(input);
  return handleSearchInput(input);
}

export function clearSearch(rootElement: HTMLElement | null): void {
  if (!rootElement) return;
  const input = rootElement.querySelector<HTMLInputElement>("[data-search-input]");
  const clear = rootElement.querySelector<HTMLElement>("[data-search-clear]");
  if (input) {
    input.value = "";
    input.focus();
  }
  if (clear) clear.hidden = true;
  const id = rootElement.dataset.searchId;
  if (id) closeSearch(id);
}

export function closeSearch(id: string): void {
  const results = document.getElementById(`${id}-results`);
  const input = document.getElementById(id) as HTMLInputElement | null;
  if (results) {
    results.hidden = true;
    results.innerHTML = "";
  }
  if (input) cancelSearch(input);
  input?.setAttribute("aria-expanded", "false");
  input?.setAttribute("aria-controls", `${id}-results`);
  input?.removeAttribute("aria-activedescendant");
  state.searches.delete(id);
}

export function cancelPendingSearches(): void {
  for (const input of getRoot().querySelectorAll<HTMLInputElement>("[data-search-input]")) {
    cancelSearch(input);
  }
}

export function reopenSearch(input: HTMLInputElement): void {
  const id = input.closest<HTMLElement>("[data-search-root]")?.dataset.searchId;
  if (!id || input.value.trim() === "") return;
  const results = document.getElementById(`${id}-results`);
  if (results && !results.hidden) return;
  void handleSearchInput(input);
}

export function closeAllSearches(): void {
  for (const element of getRoot().querySelectorAll<HTMLElement>("[data-search-root]")) {
    const id = element.dataset.searchId;
    if (id) closeSearch(id);
  }
}

async function handleSearchInput(input: HTMLInputElement): Promise<void> {
  const rootElement = input.closest<HTMLElement>("[data-search-root]");
  if (!rootElement) return;
  const id = rootElement.dataset.searchId;
  const scope = rootElement.dataset.searchScope;
  if (!id) return;
  const query = input.value;
  if (query.trim() === "") return;

  let people: SearchablePerson[] = [];
  if (scope === "global") {
    if (!state.searchIndex) {
      const status = document.getElementById(`${id}-status`);
      if (status) status.textContent = t(state.locale, "common.loading");
      input.setAttribute("aria-busy", "true");
      try {
        state.searchIndex = await loadSearchIndex();
      } catch {
        if (!input.isConnected) return;
        const container = document.getElementById(`${id}-results`);
        const message = t(state.locale, "search.error");
        if (container) {
          container.hidden = false;
          container.innerHTML = `<p class="search-empty">${escapeHtml(message)}</p>`;
        }
        const status = document.getElementById(`${id}-status`);
        if (status) status.textContent = message;
        input.setAttribute("aria-expanded", "true");
        return;
      } finally {
        input.removeAttribute("aria-busy");
      }
    }
    people = state.searchIndex;
  } else if (state.tree) {
    people = Object.values(state.tree.people);
  }

  if (!input.isConnected || input.value !== query) return;
  const all = searchPeople(people, query.slice(0, 120));
  const results = all.slice(0, 20).map((result) => result.person);
  state.searches.set(id, { items: results, active: -1 });

  const container = document.getElementById(`${id}-results`);
  if (!container) return;
  container.hidden = false;
  input.setAttribute("aria-expanded", "true");
  input.removeAttribute("aria-activedescendant");
  container.innerHTML = renderResults(id, results, scope === "global", all.length);
  input.setAttribute("aria-controls", results.length > 0 ? `${id}-listbox` : `${id}-results`);
  const status = document.getElementById(`${id}-status`);
  if (status) {
    status.textContent =
      results.length === 0
        ? t(state.locale, "search.noResults")
        : countLabel(results.length, all.length);
  }
  // Enter opens the first result, so show it as active from the start.
  if (results.length > 0) updateActive(id, 0);
}

function updateActive(id: string, index: number): void {
  const search = state.searches.get(id);
  /* v8 ignore next -- only called right after a search stored its state */
  if (!search) return;
  search.active = index;
  const input = document.getElementById(id);
  const container = document.getElementById(`${id}-results`);
  if (!container) return;
  for (const option of container.querySelectorAll<HTMLElement>("[data-result-index]")) {
    const optionIndex = Number(option.dataset.resultIndex);
    const active = optionIndex === index;
    option.classList.toggle("is-active", active);
    option.setAttribute("aria-selected", String(active));
    if (active) {
      input?.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    }
  }
}

export function chooseResult(option: HTMLElement): void {
  const rootElement = option.closest<HTMLElement>("[data-search-root]");
  if (!rootElement) return;
  const id = rootElement.dataset.searchId;
  const scope = rootElement.dataset.searchScope;
  if (!id) return;
  const search = state.searches.get(id);
  const index = Number(option.dataset.resultIndex);
  const item = search?.items[index];
  if (!item) return;

  closeAllSearches();
  if (scope === "global" && item.tree) {
    window.location.hash = routeHash({ name: "tree", treeId: item.tree, focus: item.key });
  } else {
    scrollToPerson(item.key, true);
  }
}

export function onSearchKeydown(event: KeyboardEvent): void {
  const target = event.target;
  const input =
    target instanceof HTMLElement ? target.closest<HTMLInputElement>("[data-search-input]") : null;
  if (!input) return;
  if (event.isComposing || event.keyCode === 229) return;
  const rootElement = input.closest<HTMLElement>("[data-search-root]");
  const id = rootElement?.dataset.searchId;
  if (!id) return;
  if (event.key === "Enter") {
    const pending = flushSearch(input);
    if (pending) {
      // A search was still debouncing: wait for it, then open its first result.
      event.preventDefault();
      void pending.then(() => {
        const search = state.searches.get(id);
        if (!search || search.items.length === 0) return;
        const option = document.getElementById(`${id}-result-0`);
        /* v8 ignore next -- non-empty results always render option 0 */
        if (option) chooseResult(option);
      });
      return;
    }
  }
  if (event.key === "Escape") {
    cancelSearch(input);
    const open = document.getElementById(`${id}-results`)?.hidden === false;
    if (open) {
      closeSearch(id);
      return;
    }
    if (input.value !== "") {
      input.value = "";
      const clear = rootElement.querySelector<HTMLElement>("[data-search-clear]");
      if (clear) clear.hidden = true;
      closeSearch(id);
      return;
    }
    input.blur();
    return;
  }
  const search = state.searches.get(id);
  if (!search) return;

  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (search.items.length > 0) updateActive(id, (search.active + 1) % search.items.length);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (search.items.length > 0) {
      updateActive(id, (search.active - 1 + search.items.length) % search.items.length);
    }
  } else if (event.key === "Enter") {
    /* v8 ignore next -- covered by the keyboard tests but miscounted by v8 */
    const index = search.active >= 0 ? search.active : search.items.length > 0 ? 0 : -1;
    if (index >= 0) {
      event.preventDefault();
      const option = document.getElementById(`${id}-result-${index}`);
      if (option) chooseResult(option);
    }
  }
}
