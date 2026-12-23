import { describe, expect, it } from "vitest";
import { parseRoute, routeHash } from "../src/lib/router";

describe("hash router", () => {
  it("parses the home route", () => {
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(parseRoute("#/")).toEqual({ name: "home" });
  });

  it("parses tree routes with a focus", () => {
    expect(parseRoute("#/tree/eldar")).toEqual({ name: "tree", treeId: "eldar" });
    expect(parseRoute("#/tree/arda?focus=arda%3Ap%3Aelrond")).toEqual({
      name: "tree",
      treeId: "arda",
      focus: "arda:p:elrond",
    });
  });

  it("parses static pages", () => {
    expect(parseRoute("#/guide")).toEqual({ name: "guide" });
    expect(parseRoute("#/about")).toEqual({ name: "about" });
  });

  it("returns notFound for unknown paths", () => {
    expect(parseRoute("#/nope")).toEqual({ name: "notFound" });
    expect(parseRoute("#/tree")).toEqual({ name: "notFound" });
    expect(parseRoute("#/tree/eldar/junk")).toEqual({ name: "notFound" });
  });

  it("keeps everything after the first question mark in the query", () => {
    expect(parseRoute("#/tree/arda?focus=a?b")).toEqual({
      name: "tree",
      treeId: "arda",
      focus: "a?b",
    });
  });

  it("falls back to home for the not-found route", () => {
    expect(routeHash({ name: "notFound" })).toBe("#/");
  });

  it("round-trips routes", () => {
    for (const route of [
      { name: "home" },
      { name: "guide" },
      { name: "about" },
      { name: "tree", treeId: "casari" },
      { name: "tree", treeId: "arda", focus: "arda:p:elrond" },
      { name: "tree", treeId: "foo bar" },
    ] as const) {
      expect(parseRoute(routeHash(route))).toEqual(route);
    }
  });
});
