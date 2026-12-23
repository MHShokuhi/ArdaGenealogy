import { html, raw } from "../lib/html";

const paths = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  external:
    '<path d="M14 4h6v6"/><path d="m20 4-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  note: '<path d="M12 3 3.5 20h17L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
  reset:
    '<path d="M4 4v6h6"/><path d="M20 20v-6h-6"/><path d="M4 10a8 8 0 0 1 13.5-5.5L20 7"/><path d="M20 14a8 8 0 0 1-13.5 5.5L4 17"/>',
  expand:
    '<path d="M8 3H3v5"/><path d="M16 3h5v5"/><path d="M8 21H3v-5"/><path d="M16 21h5v-5"/><path d="m3 3 6 6"/><path d="m21 3-6 6"/><path d="m3 21 6-6"/><path d="m21 21-6-6"/>',
  collapse:
    '<path d="M9 3v6H3"/><path d="M15 3v6h6"/><path d="M9 21v-6H3"/><path d="M15 21v-6h6"/><path d="m3 9 6-6"/><path d="m21 9-6-6"/><path d="m3 15 6 6"/><path d="m21 15-6 6"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  close: '<path d="m6 6 12 12"/><path d="m18 6-12 12"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2V5Z"/><path d="M20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2V5Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  home: '<path d="m4 11 8-7 8 7"/><path d="M6 10v10h12V10"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
  tree: '<path d="M12 21V8"/><path d="M12 13 6 9"/><path d="M12 16l6-4"/><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="8" r="2"/><circle cx="19" cy="11" r="2"/>',
};

export function icon(name: keyof typeof paths, className = ""): string {
  return html`<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${raw(paths[name] ?? "")}</svg>`;
}

export function treeSigil(theme: string): string {
  const common =
    'viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  switch (theme) {
    case "eldar":
      return html`<svg class="sigil" ${raw(common)}><path d="M32 6 37 27 58 32 37 37 32 58 27 37 6 32 27 27 32 6Z"/><circle cx="32" cy="32" r="3"/></svg>`;
    case "atanatari":
      return html`<svg class="sigil" ${raw(common)}><path d="M6 50 22 24 32 38 42 20 58 50"/><path d="M6 50h52"/><path d="M22 24v-8"/><path d="M42 20v-6"/></svg>`;
    case "atani":
      return html`<svg class="sigil" ${raw(common)}><path d="m12 34 4-16 10 10L32 14l6 14 10-10 4 16"/><path d="M12 34h40"/><path d="M16 42h32"/><path d="M22 50h20"/></svg>`;
    case "casari":
      return html`<svg class="sigil" ${raw(common)}><path d="M10 24h44l-4 8H14l-4-8Z"/><path d="M18 32v14h28V32"/><path d="M24 46v8h16v-8"/><path d="M26 20h12"/></svg>`;
    case "periandi":
      return html`<svg class="sigil" ${raw(common)}><path d="M32 56c-14-8-18-20-14-32 14 0 22 10 14 32Z"/><path d="M32 56c14-8 18-20 14-32-14 0-22 10-14 32Z"/><path d="M32 56V28"/><path d="M8 56h48"/></svg>`;
    default:
      return html`<svg class="sigil" ${raw(common)}><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/><path d="M32 4v10"/><path d="M32 50v10"/><path d="M4 32h10"/><path d="M50 32h10"/></svg>`;
  }
}
