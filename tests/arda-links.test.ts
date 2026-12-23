import { describe, expect, it } from "vitest";
import { decodeEntities, parseIndex } from "../scripts/build-arda-links.mjs";

describe("Arda link helpers", () => {
  it("decodes entities without throwing on out-of-range code points", () => {
    expect(decodeEntities("&#65;&amp;&quot;")).toBe('A&"');
    expect(decodeEntities("&#1114112;")).toBe("\uFFFD");
  });

  it("parses index anchors into folded entries", () => {
    expect(parseIndex('<a href="https://arda.ir/elrond/">Elrond</a>')).toEqual([
      {
        slug: "elrond",
        text: "Elrond",
        foldedText: "elrond",
        url: "https://arda.ir/elrond/",
        base: "elrond",
      },
    ]);
  });
});
