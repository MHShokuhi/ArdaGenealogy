// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeManifest, makeTree } from "./fixtures";

const manifest = makeManifest();
const tree = makeTree();
const searchIndex = Object.values(tree.people).map((person) => ({
  key: person.key,
  tree: person.tree,
  name: person.name,
  aliases: person.aliases,
  title: person.title,
  nation: person.nation,
  birth: person.birth,
  death: person.death,
  ardaUrl: person.ardaUrl,
}));

function json(data: unknown): Response {
  return { ok: true, json: async () => data } as unknown as Response;
}

describe("app", () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '<div id="app"></div>';
    window.history.replaceState(null, "", "#/tree/eldar");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("trees/eldar.json")) return json(tree);
        if (url.includes("search-index.json")) return json(searchIndex);
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders a tree, searches inside it, focuses a result and switches language", async () => {
    const { startApp } = await import("../src/app");
    const root = document.getElementById("app");
    expect(root).not.toBeNull();
    await startApp(root!);

    expect(document.body.textContent).toContain("الف‌ها");
    expect(document.body.textContent).toContain("Elrond");
    expect(document.body.textContent).toContain("بنیان‌گذاران");

    const input = document.getElementById("tree-search") as HTMLInputElement;
    input.value = "Elrond";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    await vi.waitFor(() =>
      expect(document.querySelector('[data-result-index="0"]')).not.toBeNull(),
    );
    const result = document.querySelector<HTMLElement>('[data-result-index="0"]');
    expect(result?.textContent).toContain("Elrond");
    result?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(window.location.hash).toContain("focus=eldar%3Ap%3Aelrond");
    const card = document.getElementById("p-eldar:p:elrond");
    expect(card?.classList.contains("is-focused")).toBe(true);

    document
      .querySelector<HTMLElement>('[data-locale="en"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(() => expect(document.documentElement.lang).toBe("en"));
    await vi.waitFor(() => expect(document.body.textContent).toContain("Elrond"));
    expect(document.body.textContent).toContain("Elves");
  });

  it("returns focus to the language button after switching", async () => {
    const { startApp } = await import("../src/app");
    const root = document.getElementById("app");
    await startApp(root!);

    document
      .querySelector<HTMLElement>('[data-locale="en"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector('[data-locale="en"]')),
    );
  });

  it("does not repaint a stale tree response after navigating away", async () => {
    const { startApp } = await import("../src/app");
    let resolveTree!: (value: Response) => void;
    const treeResponse = new Promise<Response>((resolve) => {
      resolveTree = resolve;
    });
    let requested = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("trees/eldar.json")) {
          requested = true;
          return treeResponse;
        }
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );

    const root = document.getElementById("app");
    const started = startApp(root!);
    await vi.waitFor(() => expect(requested).toBe(true));

    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    resolveTree(json(tree));
    await started;
    expect(document.querySelector(".prose-page")).not.toBeNull();
    expect(document.body.textContent).not.toContain("Elrond");
  });

  it("moves focus to main from the skip link without changing the route", async () => {
    const { startApp } = await import("../src/app");
    const root = document.getElementById("app");
    await startApp(root!);

    const hash = window.location.hash;
    const skip = document.querySelector<HTMLElement>(".skip-link");
    expect(skip).not.toBeNull();

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    skip?.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(window.location.hash).toBe(hash);
    expect(document.activeElement?.id).toBe("main");
  });

  it("scrolls to the top on navigation and moves focus to main", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const scrollTo = vi.mocked(window.scrollTo);
    scrollTo.mockClear();
    document.querySelector<HTMLElement>('[data-locale="en"]')?.focus();

    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    expect(document.activeElement?.id).toBe("main");
  });

  it("focuses the person when opening a deep link with a focus query", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    window.history.replaceState(null, "", "#/tree/eldar?focus=eldar%3Ap%3Aelrond");
    window.dispatchEvent(new HashChangeEvent("hashchange"));

    await vi.waitFor(() =>
      expect(document.getElementById("p-eldar:p:elrond")?.classList.contains("is-focused")).toBe(
        true,
      ),
    );
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(document.getElementById("p-eldar:p:elrond")),
    );
  });

  it("only marks the current nav item with aria-current", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    expect(document.querySelector('.nav-link[href="#/"]')?.getAttribute("aria-current")).toBeNull();

    window.history.replaceState(null, "", "#/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() =>
      expect(document.querySelector('.nav-link[href="#/"]')?.getAttribute("aria-current")).toBe(
        "page",
      ),
    );
  });

  it("hides the clear button for whitespace-only input", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const input = document.getElementById("tree-search") as HTMLInputElement;
    const clear = document.querySelector<HTMLElement>("[data-search-clear]");
    input.value = "   ";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(clear?.hidden).toBe(true);
  });

  it("collapses, expands, resets and scrolls to top from the toolbar", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const click = (selector: string) =>
      document
        .querySelector<HTMLElement>(selector)
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    click('[data-action="collapse-all"]');
    expect(document.querySelectorAll("[data-collapsible].is-collapsed").length).toBeGreaterThan(0);
    click('[data-action="expand-all"]');
    expect(document.querySelectorAll("[data-collapsible].is-collapsed")).toHaveLength(0);
    click('[data-action="to-top"]');
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(document.activeElement?.id).toBe("main");
    click('[data-action="unknown-action"]');

    window.history.replaceState(null, "", "#/tree/eldar?focus=eldar%3Ap%3Aelrond");
    click('[data-action="reset"]');
    expect(window.location.hash).toBe("#/tree/eldar");
  });

  it("opens a person from a relation chip and clears the search input", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    document
      .querySelector<HTMLElement>("[data-person-target]")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const card = document.querySelector<HTMLElement>(".person-card.is-focused");
    expect(card).not.toBeNull();
    expect(window.location.hash).toContain("focus=");

    const input = document.getElementById("tree-search") as HTMLInputElement;
    input.value = "Elrond";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document
      .querySelector<HTMLElement>("[data-search-clear]")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(input.value).toBe("");
  });

  it("closes the search popup on an outside click and on focus loss", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);
    const input = document.getElementById("tree-search") as HTMLInputElement;

    input.focus();
    input.value = "Elrond";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());

    document.getElementById("main")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.getElementById("tree-search-results")?.hidden).toBe(true);

    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    input.blur();
    await vi.waitFor(() =>
      expect(document.getElementById("tree-search-results")?.hidden).toBe(true),
    );

    input.focus();
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
  });

  it("jumps to a generation from the select", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const select = document.querySelector<HTMLSelectElement>("[data-generation-jump]");
    expect(select).not.toBeNull();
    const option = [...select!.options].find((item) => item.value.startsWith("gen-"));
    expect(option).toBeDefined();
    select!.value = option!.value;
    select!.dispatchEvent(new Event("change", { bubbles: true }));

    expect(select!.value).toBe("");
    expect(document.getElementById(option!.value)?.classList.contains("is-focused")).toBe(true);
  });

  it("retries after a failed tree load", async () => {
    let fail = true;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("trees/eldar.json")) {
          if (fail) throw new Error("offline");
          return json(tree);
        }
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    expect(document.querySelector(".error-page")).not.toBeNull();
    fail = false;
    document
      .querySelector<HTMLElement>('[data-action="retry"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(() => expect(document.body.textContent).toContain("Elrond"));
  });

  it("shows not found for an unknown tree and an error page when the manifest fails", async () => {
    const { startApp } = await import("../src/app");
    window.history.replaceState(null, "", "#/tree/does-not-exist");
    await startApp(document.getElementById("app")!);
    expect(document.querySelector(".not-found")).not.toBeNull();

    vi.resetModules();
    document.body.innerHTML = '<div id="app"></div>';
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    const { startApp: restart } = await import("../src/app");
    await restart(document.getElementById("app")!);
    expect(document.querySelector(".error-page")).not.toBeNull();
  });

  it("restores a stored scroll position on back navigation", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    const target = "#/tree/eldar?focus=eldar%3Ap%3Aarwen";
    sessionStorage.setItem(`arda-genealogy.scroll:${target}`, "123");
    window.history.replaceState(null, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() =>
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 123, behavior: "instant" }),
    );
    // A restored scroll wins over focusing the linked person.
    expect(document.activeElement).not.toBe(document.getElementById("p-eldar:p:arwen"));
  });

  it("handles card toggles, unknown actions, unrelated input/change events and focusout", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const toggle = document.querySelector<HTMLElement>("[data-collapse-toggle]")!;
    toggle.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    const unknown = document.createElement("button");
    unknown.dataset.action = "nope";
    document.getElementById("app")!.append(unknown);
    unknown.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    document.getElementById("main")!.dispatchEvent(new Event("input", { bubbles: true }));

    const select = document.querySelector<HTMLSelectElement>("[data-generation-jump]")!;
    select.value = "";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    for (const value of ["main", "missing-element"]) {
      const option = document.createElement("option");
      option.value = value;
      select.append(option);
    }
    select.value = "main";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    expect(window.scrollTo).toHaveBeenCalled();
    select.value = "missing-element";
    select.dispatchEvent(new Event("change", { bubbles: true }));

    document
      .querySelector(".search-label")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const bare = document.createElement("div");
    bare.dataset.searchRoot = "";
    bare.innerHTML = "<input data-search-input />";
    document.getElementById("app")!.append(bare);
    bare.querySelector("input")!.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 10));

    const input = document.getElementById("tree-search") as HTMLInputElement;
    input.focus();
    input.value = "Elrond";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    input.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    input.blur();
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(document.getElementById("tree-search-results")?.hidden).toBe(false);
  });

  it("ignores invalid stored scroll values and survives storage failures", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    sessionStorage.setItem("arda-genealogy.scroll:#/guide", "not-a-number");
    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    sessionStorage.setItem("arda-genealogy.scroll:#/about", "-5");
    window.history.replaceState(null, "", "#/about");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    window.history.replaceState(null, "", "#/tree/eldar");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.body.textContent).toContain("Elrond"));

    // The in-memory map answers before storage is consulted again.
    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    // A hash with no stored entry at all: the raw value is null.
    window.history.replaceState(null, "", "#/about");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());
  });

  it("reads a null stored scroll entry without failing", async () => {
    sessionStorage.clear();
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);
    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());
  });

  it("ignores a manifest that fails or resolves after navigating away", async () => {
    let rejectManifest!: (reason: Error) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Promise<Response>((_, reject) => {
            rejectManifest = reject;
          }),
      ),
    );
    const { startApp } = await import("../src/app");
    const started = startApp(document.getElementById("app")!);
    await vi.waitFor(() => expect(rejectManifest).toBeDefined());
    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    rejectManifest(new Error("offline"));
    await started;
    expect(document.querySelector(".error-page")).not.toBeNull();

    vi.resetModules();
    document.body.innerHTML = '<div id="app"></div>';
    let resolveManifest!: (value: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Promise<Response>((resolve) => {
            resolveManifest = resolve;
          }),
      ),
    );
    const { startApp: restart } = await import("../src/app");
    const restarted = restart(document.getElementById("app")!);
    await vi.waitFor(() => expect(resolveManifest).toBeDefined());
    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    resolveManifest(json(manifest));
    await restarted;
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());
  });

  it("keeps the saved-scroll memory bounded", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);
    for (let index = 1; index <= 101; index++) {
      window.history.replaceState(null, "", `#/missing-${index}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
    await vi.waitFor(() => expect(document.querySelector(".not-found")).not.toBeNull());
  });

  it("renders the about and not-found routes", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    window.history.replaceState(null, "", "#/about");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    window.history.replaceState(null, "", "#/nope");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".not-found")).not.toBeNull());
  });

  it("ignores a stale tree failure after navigating away", async () => {
    let rejectTree!: (reason: Error) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("trees/eldar.json")) {
          return new Promise<Response>((_, reject) => {
            rejectTree = reject;
          });
        }
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
    const { startApp } = await import("../src/app");
    const started = startApp(document.getElementById("app")!);
    await vi.waitFor(() => expect(rejectTree).toBeDefined());

    window.history.replaceState(null, "", "#/guide");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".prose-page")).not.toBeNull());

    rejectTree(new Error("offline"));
    await started;
    expect(document.querySelector(".prose-page")).not.toBeNull();
    expect(document.querySelector(".error-page")).toBeNull();
  });

  it("treats an empty hash as home", async () => {
    window.history.replaceState(null, "", "/");
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);
    expect(document.querySelector(".hero")).not.toBeNull();

    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await vi.waitFor(() => expect(document.querySelector(".hero")).not.toBeNull());
  });

  it("ignores a locale switch to the current locale and starts only once", async () => {
    const { startApp } = await import("../src/app");
    const { setLocale } = await import("../src/app/route");
    const { state } = await import("../src/app/state");
    const root = document.getElementById("app")!;
    await startApp(root);
    const title = document.title;
    setLocale(state.locale);
    expect(document.title).toBe(title);
    await startApp(root);
  });

  it("navigates search results with the keyboard and clears on Escape", async () => {
    const { startApp } = await import("../src/app");
    await startApp(document.getElementById("app")!);

    const input = document.getElementById("tree-search") as HTMLInputElement;
    input.value = "el";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-result-index="1"]')).not.toBeNull(),
    );
    expect(input.getAttribute("aria-controls")).toBe("tree-search-listbox");
    expect(document.querySelector('[role="listbox"]')?.id).toBe("tree-search-listbox");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const lastIndex = document.querySelectorAll("[data-result-index]").length - 1;
    expect(input.getAttribute("aria-activedescendant")).toBe(`tree-search-result-${lastIndex}`);

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(input.value).toBe("el");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-controls")).toBe("tree-search-results");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(input.value).toBe("");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
});
