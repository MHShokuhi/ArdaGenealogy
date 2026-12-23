import { describe, expect, it } from "vitest";
import { icon, treeSigil } from "../src/components/icons";

describe("icons", () => {
  it("renders a known icon, keeps the extra class and tolerates unknown names", () => {
    expect(icon("search")).toContain("<circle");
    expect(icon("chevron", "extra")).toContain('class="icon extra"');
    expect(icon("does-not-exist" as never)).toContain("<svg");
    expect(icon("does-not-exist" as never)).not.toContain("<path");
  });

  it("renders a distinct sigil for every theme plus a default", () => {
    const themes = ["eldar", "atanatari", "atani", "casari", "periandi"];
    const sigils = themes.map((theme) => treeSigil(theme));
    expect(new Set(sigils).size).toBe(themes.length);
    expect(treeSigil("unknown")).toContain('<circle cx="32" cy="32" r="22"/>');
  });
});
