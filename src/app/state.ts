import type { Locale } from "../i18n";
import { readLocale } from "../lib/prefs";
import type { SearchablePerson } from "../lib/search";
import type { Manifest, SearchEntry, TreeData, TreeId } from "../types";

export interface SearchState {
  items: SearchablePerson[];
  active: number;
}

export interface AppState {
  locale: Locale;
  manifest: Manifest | null;
  tree: TreeData | null;
  treeId: TreeId | null;
  searchIndex: SearchEntry[] | null;
  searches: Map<string, SearchState>;
  currentHash: string;
  renderToken: number;
}

export function createAppState(): AppState {
  return {
    locale: readLocale(),
    manifest: null,
    tree: null,
    treeId: null,
    searchIndex: null,
    searches: new Map(),
    currentHash: "",
    renderToken: 0,
  };
}

export const state: AppState = createAppState();

let root: HTMLElement | null = null;

/** Test hook: restore the module to its start-up state. */
export function resetAppState(): void {
  Object.assign(state, createAppState());
  root = null;
}

export function getRoot(): HTMLElement {
  if (!root) throw new Error("Root element is not set; call setRoot first.");
  return root;
}

export function setRoot(element: HTMLElement): void {
  root = element;
}
