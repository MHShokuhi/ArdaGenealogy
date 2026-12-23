// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  escapeHtml,
  highlight,
  openAncestors,
  safeHref,
  scrollToElement,
  scrollToTop,
  stickyOffset,
} from "../src/lib/dom";

describe("dom helpers", () => {
  it("escapes HTML", () => {
    expect(escapeHtml(`<img src="x" onerror='alert(1)'>`)).toBe(
      "&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;",
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("removes the highlight after the timeout", () => {
    vi.useFakeTimers();
    const element = document.createElement("div");
    highlight(element);
    expect(element.classList.contains("is-focused")).toBe(true);
    vi.advanceTimersByTime(4200);
    expect(element.classList.contains("is-focused")).toBe(false);
  });

  it("extends the highlight when it is re-applied", () => {
    vi.useFakeTimers();
    const element = document.createElement("div");
    highlight(element);
    vi.advanceTimersByTime(3000);
    highlight(element);
    vi.advanceTimersByTime(3000);
    expect(element.classList.contains("is-focused")).toBe(true);
    vi.advanceTimersByTime(1300);
    expect(element.classList.contains("is-focused")).toBe(false);
  });

  it("opens every collapsed ancestor and updates the open label", () => {
    document.body.innerHTML = `
      <section data-collapsible class="is-collapsed">
        <header><button data-collapse-toggle aria-expanded="false"></button></header>
        <div>
          <article data-collapsible class="is-collapsed">
            <header><button data-collapse-toggle aria-expanded="false" data-label-open="Open children" data-label-close="Close children"></button></header>
            <div id="target"></div>
          </article>
        </div>
      </section>`;
    openAncestors(document.getElementById("target")!);
    expect(document.querySelectorAll(".is-collapsed")).toHaveLength(0);
    for (const toggle of document.querySelectorAll("[data-collapse-toggle]")) {
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
    }
    const labelled = document.querySelector('[data-label-close="Close children"]');
    expect(labelled?.getAttribute("aria-label")).toBe("Close children");
    expect((labelled as HTMLElement).title).toBe("Close children");
  });

  it("opens a collapsed ancestor that has no toggle", () => {
    document.body.innerHTML = `
      <section data-collapsible class="is-collapsed"><div id="no-toggle"></div></section>`;
    openAncestors(document.getElementById("no-toggle")!);
    expect(document.querySelector(".is-collapsed")).toBeNull();
  });
});

describe("dom scrolling and links", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  function stubMotion(reduced: boolean): void {
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }

  it("only allows https links", () => {
    expect(safeHref("https://arda.ir/x/")).toBe("https://arda.ir/x/");
    expect(safeHref("http://arda.ir/")).toBeNull();
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("not a url")).toBeNull();
    expect(safeHref(null)).toBeNull();
    expect(safeHref("")).toBeNull();
  });

  it("falls back to 96px without a toolbar and measures it when present", () => {
    expect(stickyOffset()).toBe(96);
    const toolbar = document.createElement("div");
    toolbar.className = "tree-toolbar";
    vi.spyOn(toolbar, "getBoundingClientRect").mockReturnValue({ height: 50 } as DOMRect);
    document.body.append(toolbar);
    expect(stickyOffset()).toBe(62);
  });

  it("scrolls below the sticky toolbar or centered, honouring reduced motion", () => {
    stubMotion(false);
    const element = document.createElement("div");
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
      top: 200,
      height: 20,
    } as DOMRect);

    scrollToElement(element);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 104, behavior: "smooth" });

    scrollToElement(element, { center: true });
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: Math.max(0, 200 - window.innerHeight / 2 + 10),
      behavior: "smooth",
    });

    vi.unstubAllGlobals();
    stubMotion(true);
    scrollToTop();
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
  });
});
