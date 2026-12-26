import { isLocale } from "../i18n";
import {
  highlight,
  openAncestors,
  scrollToElement,
  scrollToTop,
  syncToTopButton,
} from "../lib/dom";
import { scrollToPerson } from "./focus";
import { applyLocale, renderRoute, setLocale, setRestoreScroll } from "./route";
import {
  chooseResult,
  clearSearch,
  closeAllSearches,
  closeSearch,
  onSearchKeydown,
  reopenSearch,
  scheduleSearch,
} from "./search";
import { getRoot, setRoot, state } from "./state";
import { resetTree, setAllCollapsed, toggleCollapsible } from "./tree";

const SCROLL_MEMORY_LIMIT = 100;
const scrollMemory = new Map<string, number>();

function saveScroll(hash: string): void {
  // Re-insert so eviction drops the least recently used route, not the oldest.
  scrollMemory.delete(hash);
  scrollMemory.set(hash, window.scrollY);
  if (scrollMemory.size > SCROLL_MEMORY_LIMIT) {
    scrollMemory.delete(scrollMemory.keys().next().value as string);
  }
  try {
    sessionStorage.setItem(`arda-genealogy.scroll:${hash}`, String(window.scrollY));
  } catch {
    // Storage can be unavailable; the in-memory map still covers this session.
  }
}

function storedScroll(hash: string): number | null {
  const cached = scrollMemory.get(hash);
  if (cached !== undefined) return cached;
  try {
    const raw = sessionStorage.getItem(`arda-genealogy.scroll:${hash}`);
    if (raw !== null) {
      const value = Number(raw);
      if (Number.isFinite(value) && value >= 0) return value;
    }
  } catch {
    // Ignore storage failures and fall back to the top of the page.
  }
  return null;
}

function handleAction(action: string | undefined): void {
  switch (action) {
    case "expand-all":
      setAllCollapsed(false);
      break;
    case "collapse-all":
      setAllCollapsed(true);
      break;
    case "reset":
      resetTree();
      break;
    case "to-top":
      scrollToTop();
      document.getElementById("main")?.focus({ preventScroll: true });
      break;
    case "retry":
      void renderRoute();
      break;
    default:
      break;
  }
}

function bindEvents(): void {
  const root = getRoot();
  root.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-skip-link]")) {
      event.preventDefault();
      document.getElementById("main")?.focus();
      return;
    }
    const localeButton = target.closest<HTMLElement>("[data-locale]");
    if (localeButton?.dataset.locale && isLocale(localeButton.dataset.locale)) {
      setLocale(localeButton.dataset.locale);
      return;
    }
    const toggle = target.closest<HTMLElement>("[data-collapse-toggle]");
    if (toggle) {
      toggleCollapsible(toggle);
      return;
    }
    const person = target.closest<HTMLElement>("[data-person-target]");
    if (person?.dataset.personTarget) {
      scrollToPerson(person.dataset.personTarget, true);
      return;
    }
    const result = target.closest<HTMLElement>("[data-result-index]");
    if (result) {
      chooseResult(result);
      return;
    }
    const clear = target.closest<HTMLElement>("[data-search-clear]");
    if (clear) {
      clearSearch(clear.closest<HTMLElement>("[data-search-root]"));
      return;
    }
    const action = target.closest<HTMLElement>("[data-action]");
    if (action) {
      handleAction(action.dataset.action);
      return;
    }
    if (!target.closest("[data-search-root]")) closeAllSearches();
  });

  root.addEventListener("input", (event) => {
    const input = (event.target as HTMLElement).closest<HTMLInputElement>("[data-search-input]");
    if (!input) return;
    const clear = input
      .closest<HTMLElement>("[data-search-root]")
      ?.querySelector<HTMLElement>("[data-search-clear]");
    if (clear) clear.hidden = input.value.trim().length === 0;
    scheduleSearch(input);
  });

  root.addEventListener("focusin", (event) => {
    const input = (event.target as HTMLElement).closest<HTMLInputElement>("[data-search-input]");
    if (input) reopenSearch(input);
  });

  let pointerDownInSearch = false;
  root.addEventListener("pointerdown", (event) => {
    pointerDownInSearch = Boolean((event.target as HTMLElement).closest("[data-search-root]"));
  });
  // A completed click no longer needs the focusout deferral. Without this, a
  // click into the search box leaves the flag set and the next Tab-out keeps
  // the results open.
  root.addEventListener("click", () => {
    pointerDownInSearch = false;
  });
  root.addEventListener("focusout", (event) => {
    const searchRoot = (event.target as HTMLElement).closest<HTMLElement>("[data-search-root]");
    if (!searchRoot) return;
    // Defer so a click on a result (which moves focus first) still wins.
    window.setTimeout(() => {
      const keepOpen = pointerDownInSearch;
      pointerDownInSearch = false;
      if (keepOpen || searchRoot.contains(document.activeElement)) return;
      const id = searchRoot.dataset.searchId;
      if (id) closeSearch(id);
    }, 0);
  });

  root.addEventListener("keydown", onSearchKeydown);
  window.addEventListener("scroll", syncToTopButton, { passive: true });

  root.addEventListener("change", (event) => {
    const select = (event.target as HTMLElement).closest<HTMLSelectElement>(
      "[data-generation-jump]",
    );
    if (!select?.value) return;
    const target = document.getElementById(select.value);
    select.value = "";
    if (!target) return;
    openAncestors(target);
    highlight(target);
    const head = target.querySelector<HTMLElement>(":scope > .generation-head") ?? target;
    scrollToElement(head);
  });
}

let started = false;

export async function startApp(element: HTMLElement): Promise<void> {
  if (started) return;
  started = true;
  setRoot(element);
  applyLocale();
  bindEvents();
  state.currentHash = window.location.hash || "#/";
  let pendingScroll: number | null = null;
  window.addEventListener("popstate", () => {
    const hash = window.location.hash || "#/";
    pendingScroll = hash === state.currentHash ? null : storedScroll(hash);
  });
  window.addEventListener("hashchange", () => {
    saveScroll(state.currentHash);
    state.currentHash = window.location.hash || "#/";
    setRestoreScroll(pendingScroll);
    pendingScroll = null;
    void renderRoute();
  });
  await renderRoute();
}
