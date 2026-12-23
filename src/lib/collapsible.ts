/**
 * One contract for every collapsible box: `[data-collapsible]` wraps a
 * `:scope > header [data-collapse-toggle]`, and the toggle carries
 * `data-label-open` / `data-label-close` plus `aria-expanded`.
 */
export function setCollapsed(box: HTMLElement, collapsed: boolean): void {
  box.classList.toggle("is-collapsed", collapsed);
  const toggle = box.querySelector<HTMLElement>(":scope > header [data-collapse-toggle]");
  if (!toggle) return;
  toggle.setAttribute("aria-expanded", String(!collapsed));
  const label = collapsed ? toggle.dataset.labelOpen : toggle.dataset.labelClose;
  if (label) {
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
}

/** Flips a box and returns whether it is now collapsed. */
export function toggleCollapsed(box: HTMLElement): boolean {
  const collapsed = !box.classList.contains("is-collapsed");
  setCollapsed(box, collapsed);
  return collapsed;
}
