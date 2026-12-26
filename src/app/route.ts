import { loadManifest, loadTree } from "../data";
import { direction, type Locale, t } from "../i18n";
import { syncToTopButton } from "../lib/dom";
import { treeName } from "../lib/format";
import { html } from "../lib/html";
import { saveLocale } from "../lib/prefs";
import { parseRoute } from "../lib/router";
import { renderAbout } from "../views/about";
import { renderGuide } from "../views/guide";
import { renderHome } from "../views/home";
import { type NavKey, renderLayout } from "../views/layout";
import { renderNotFound } from "../views/notfound";
import { renderTreePage } from "../views/tree";
import { scrollToPerson } from "./focus";
import { cancelPendingSearches } from "./search";
import { getRoot, state } from "./state";

let restoreScroll: number | null = null;

export function setRestoreScroll(value: number | null): void {
  restoreScroll = value;
}

export function applyLocale(): void {
  document.documentElement.lang = state.locale;
  document.documentElement.dir = direction(state.locale);
}

function paint(
  content: string,
  active: NavKey,
  theme: string,
  title: string,
  restore = true,
): void {
  document.body.dataset.theme = theme;
  document.title = title;
  const root = getRoot();
  const hadFocus = root.contains(document.activeElement);
  root.innerHTML = renderLayout({ locale: state.locale, active, content });
  if (hadFocus) document.getElementById("main")?.focus({ preventScroll: true });
  if (restore) {
    window.scrollTo({ top: restoreScroll ?? 0, behavior: "instant" });
    restoreScroll = null;
  }
  syncToTopButton();
}

function loadingView(): string {
  return html`<section class="loading-page" aria-live="polite"><span class="loading-mark" aria-hidden="true"></span><p>${t(state.locale, "common.loading")}</p></section>`;
}

function errorView(): string {
  return html`
<section class="error-page">
  <h1>${t(state.locale, "common.error")}</h1>
  <button type="button" class="button-link" data-action="retry">${t(state.locale, "common.retry")}</button>
</section>`;
}

export async function renderRoute(): Promise<void> {
  const token = ++state.renderToken;
  const route = parseRoute(window.location.hash);
  state.tree = null;
  state.treeId = null;
  cancelPendingSearches();
  state.searches.clear();

  if (!state.manifest) {
    try {
      state.manifest = await loadManifest();
    } catch {
      if (token !== state.renderToken) return;
      paint(errorView(), "home", "home", t(state.locale, "common.error"));
      return;
    }
    if (token !== state.renderToken) return;
  }

  if (route.name === "home") {
    paint(renderHome(state.manifest, state.locale), "home", "home", t(state.locale, "site.name"));
    return;
  }

  if (route.name === "guide") {
    paint(
      renderGuide(state.locale),
      "guide",
      "guide",
      `${t(state.locale, "guide.title")} · ${t(state.locale, "site.name")}`,
    );
    return;
  }

  if (route.name === "about") {
    paint(
      renderAbout(state.locale),
      "about",
      "about",
      `${t(state.locale, "about.title")} · ${t(state.locale, "site.name")}`,
    );
    return;
  }

  if (route.name === "notFound") {
    paint(
      renderNotFound(state.locale),
      "home",
      "home",
      `${t(state.locale, "notfound.title")} · ${t(state.locale, "site.name")}`,
    );
    return;
  }

  const meta = state.manifest.trees.find((item) => item.id === route.treeId);
  if (!meta) {
    paint(
      renderNotFound(state.locale),
      "home",
      "home",
      `${t(state.locale, "notfound.title")} · ${t(state.locale, "site.name")}`,
    );
    return;
  }

  paint(
    loadingView(),
    "tree",
    meta.theme,
    `${treeName(meta, state.locale)} · ${t(state.locale, "site.name")}`,
    false,
  );
  try {
    const tree = await loadTree(meta.id);
    if (token !== state.renderToken) return;
    state.tree = tree;
    state.treeId = meta.id;
    const restored = restoreScroll;
    paint(
      renderTreePage(tree, state.locale),
      "tree",
      tree.meta.theme,
      `${treeName(tree.meta, state.locale)} · ${t(state.locale, "site.name")}`,
    );
    window.requestAnimationFrame(() => {
      if (route.focus && restored === null) scrollToPerson(route.focus, false);
    });
  } catch {
    if (token !== state.renderToken) return;
    paint(errorView(), "tree", meta.theme, t(state.locale, "common.error"));
  }
}

export function setLocale(locale: Locale): void {
  if (locale === state.locale) return;
  restoreScroll = window.scrollY;
  state.locale = locale;
  saveLocale(locale);
  applyLocale();
  void renderRoute().then(() => {
    getRoot()
      .querySelector<HTMLElement>(`[data-locale="${locale}"]`)
      ?.focus({ preventScroll: true });
  });
}
