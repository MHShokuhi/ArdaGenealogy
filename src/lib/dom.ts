import { setCollapsed } from "./collapsible";

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

/** Height of the sticky tree toolbar plus a gap; falls back to the desktop-tuned 96px. */
export function stickyOffset(): number {
  const toolbar = document.querySelector(".tree-toolbar");
  if (!toolbar) return 96;
  return toolbar.getBoundingClientRect().height + 12;
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Scrolls `element` into view: centered when `center` is set, otherwise with
 * its top just below the sticky toolbar.
 */
export function scrollToElement(element: HTMLElement, { center = false } = {}): void {
  const rect = element.getBoundingClientRect();
  const top = center
    ? window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2
    : window.scrollY + rect.top - stickyOffset();
  window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
}

export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
}

const TO_TOP_THRESHOLD = 320;

/** Shows the floating tree button only once the page has been scrolled down. */
export function syncToTopButton(): void {
  const button = document.querySelector<HTMLElement>(".to-top");
  if (!button) return;
  button.classList.toggle("is-visible", window.scrollY > TO_TOP_THRESHOLD);
}

export function openAncestors(element: HTMLElement): void {
  let current: HTMLElement | null = element;
  while (current) {
    if (current.matches("[data-collapsible]")) setCollapsed(current, false);
    current = current.parentElement;
  }
}

const highlightTimers = new WeakMap<HTMLElement, number>();

export function highlight(element: HTMLElement): void {
  const previous = highlightTimers.get(element);
  if (previous !== undefined) window.clearTimeout(previous);
  element.classList.add("is-focused");
  highlightTimers.set(
    element,
    window.setTimeout(() => {
      element.classList.remove("is-focused");
      // scrollToPerson adds tabindex=-1; drop it with the highlight.
      element.removeAttribute("tabindex");
      highlightTimers.delete(element);
    }, 4200),
  );
}
