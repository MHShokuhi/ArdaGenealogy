import { highlight, openAncestors, scrollToElement } from "../lib/dom";
import { routeHash } from "../lib/router";
import { getRoot, state } from "./state";

export function scrollToPerson(key: string, updateHash: boolean): void {
  const card = document.getElementById(`p-${key}`);
  if (!card) return;
  getRoot()
    .querySelectorAll<HTMLElement>(".is-focused")
    .forEach((element) => {
      element.classList.remove("is-focused");
      element.removeAttribute("tabindex");
    });
  openAncestors(card);
  scrollToElement(card, { center: true });
  highlight(card);
  card.setAttribute("tabindex", "-1");
  card.focus({ preventScroll: true });
  if (updateHash && state.treeId) {
    const next = routeHash({ name: "tree", treeId: state.treeId, focus: key });
    window.history.replaceState(null, "", next);
    state.currentHash = next;
  }
}
