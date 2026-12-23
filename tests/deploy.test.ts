import { describe, expect, it } from "vitest";
import { rewrite404Html } from "../vite.config";

const PAGE = '<link rel="stylesheet" href="/404.css" />\n<a href="/">home</a>';

describe("404 page base path", () => {
  it("leaves root-absolute links alone at the domain root", () => {
    expect(rewrite404Html(PAGE, "/")).toBe(PAGE);
  });

  it("prefixes links with a project base path", () => {
    expect(rewrite404Html(PAGE, "/ArdaGenealogy/")).toBe(
      '<link rel="stylesheet" href="/ArdaGenealogy/404.css" />\n<a href="/ArdaGenealogy/">home</a>',
    );
  });

  it("rejects links outside the base path", () => {
    expect(() => rewrite404Html('<a href="/elsewhere">x</a>', "/ArdaGenealogy/")).toThrow(
      /links outside base \/ArdaGenealogy\//,
    );
  });
});
