// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("app state", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("throws until a root element is set, and reset restores the defaults", async () => {
    const { getRoot, resetAppState, setRoot, state } = await import("../src/app/state");
    expect(() => getRoot()).toThrow("Root element is not set");

    const element = document.createElement("div");
    setRoot(element);
    expect(getRoot()).toBe(element);

    state.treeId = "arda";
    state.searches.set("x", { items: [], active: -1 });
    resetAppState();
    expect(state.treeId).toBeNull();
    expect(state.searches.size).toBe(0);
    expect(() => getRoot()).toThrow("Root element is not set");
  });
});
