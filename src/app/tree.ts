import { setCollapsed, toggleCollapsed } from "../lib/collapsible";
import { scrollToElement } from "../lib/dom";
import { routeHash } from "../lib/router";
import { closeSearch } from "./search";
import { getRoot, state } from "./state";

export function toggleCollapsible(toggle: HTMLElement): void {
  const box = toggle.closest<HTMLElement>("[data-collapsible]");
  if (!box) return;
  toggleCollapsed(box);
}

export function setAllCollapsed(collapsed: boolean): void {
  for (const box of getRoot().querySelectorAll<HTMLElement>("[data-collapsible]")) {
    setCollapsed(box, collapsed);
  }
}

export function resetTree(): void {
  setAllCollapsed(false);
  for (const rootElement of getRoot().querySelectorAll<HTMLElement>("[data-search-root]")) {
    const input = rootElement.querySelector<HTMLInputElement>("[data-search-input]");
    if (input) input.value = "";
    const clear = rootElement.querySelector<HTMLElement>("[data-search-clear]");
    if (clear) clear.hidden = true;
    const id = rootElement.dataset.searchId;
    if (id) closeSearch(id);
  }
  getRoot()
    .querySelectorAll<HTMLElement>(".is-focused")
    .forEach((element) => {
      element.classList.remove("is-focused");
      element.removeAttribute("tabindex");
    });
  for (const select of getRoot().querySelectorAll<HTMLSelectElement>("[data-generation-jump]")) {
    select.value = "";
  }
  if (state.treeId) {
    const next = routeHash({ name: "tree", treeId: state.treeId });
    window.history.replaceState(null, "", next);
    state.currentHash = next;
  }
  const top = document.getElementById("genealogy-top") ?? document.getElementById("genealogy");
  if (top) scrollToElement(top);
}
