// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { setCollapsed, toggleCollapsed } from "../src/lib/collapsible";

function box(): HTMLElement {
  document.body.innerHTML = `
    <article data-collapsible>
      <header><button data-collapse-toggle aria-expanded="true" data-label-open="Open" data-label-close="Close"></button></header>
    </article>`;
  return document.querySelector<HTMLElement>("[data-collapsible]")!;
}

describe("collapsible", () => {
  it("collapses, expands and updates the toggle labels", () => {
    const element = box();
    const toggle = element.querySelector("[data-collapse-toggle]")!;
    expect(toggleCollapsed(element)).toBe(true);
    expect(element.classList.contains("is-collapsed")).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-label")).toBe("Open");
    expect(toggleCollapsed(element)).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.getAttribute("aria-label")).toBe("Close");
  });

  it("tolerates a box without a toggle and a toggle without labels", () => {
    document.body.innerHTML = `<article data-collapsible><div>no toggle</div></article>`;
    const element = document.querySelector<HTMLElement>("[data-collapsible]")!;
    expect(() => setCollapsed(element, true)).not.toThrow();
    expect(element.classList.contains("is-collapsed")).toBe(true);

    document.body.innerHTML = `
      <article data-collapsible><header><button data-collapse-toggle></button></header></article>`;
    const withToggle = document.querySelector<HTMLElement>("[data-collapsible]")!;
    setCollapsed(withToggle, true);
    expect(withToggle.querySelector("button")?.hasAttribute("aria-label")).toBe(false);
  });

  it("only reads a direct header toggle", () => {
    document.body.innerHTML = `
      <article data-collapsible>
        <div><header><button data-collapse-toggle></button></header></div>
      </article>`;
    const element = document.querySelector<HTMLElement>("[data-collapsible]")!;
    setCollapsed(element, true);
    expect(element.querySelector("button")?.hasAttribute("aria-expanded")).toBe(false);
  });
});
