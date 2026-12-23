import { describe, expect, it } from "vitest";
import { html, interpolate, raw } from "../src/lib/html";

describe("html", () => {
  it("escapes every interpolation by default", () => {
    const hostile = `"><script>alert('x')</script> & <img src=x>`;
    expect(html`<p title="${hostile}">${hostile}</p>`).toBe(
      `<p title="&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &lt;img src=x&gt;">&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &lt;img src=x&gt;</p>`,
    );
  });

  it("keeps static template text untouched", () => {
    expect(html`<p class="a & b">x</p>`).toBe(`<p class="a & b">x</p>`);
  });

  it("stringifies numbers and booleans and drops null and undefined", () => {
    expect(html`${1}${true}${false}${null}${undefined}!`).toBe("1truefalse!");
  });

  it("concatenates arrays element by element", () => {
    expect(html`<ul>${["<a>", 2, null, ["nested"]]}</ul>`).toBe("<ul>&lt;a&gt;2nested</ul>");
  });

  it("passes raw fragments through unescaped", () => {
    expect(html`<div>${raw("<b>bold</b>")}</div>`).toBe("<div><b>bold</b></div>");
    expect(html`${raw(3)}${raw(null)}`).toBe("3");
  });

  it("requires raw() around nested templates that return plain strings", () => {
    const inner = html`<b>${"<i>"}</b>`;
    expect(html`<p>${inner}</p>`).toBe("<p>&lt;b&gt;&amp;lt;i&amp;gt;&lt;/b&gt;</p>");
    expect(html`<p>${raw(inner)}</p>`).toBe("<p><b>&lt;i&gt;</b></p>");
  });

  it("does not double escape a fragment composed through raw()", () => {
    const card = html`<span title="${`"x"`}">${"&"}</span>`;
    expect(html`${raw(card)}`).toBe(`<span title="&quot;x&quot;">&amp;</span>`);
  });

  it("interpolates named values, escaping them and keeping unknown placeholders", () => {
    expect(interpolate("Hi {name}, {missing}", { name: "<x>" })).toBe("Hi &lt;x&gt;, {missing}");
    expect(interpolate("n {n} {n}", { n: 3 })).toBe("n 3 3");
    expect(interpolate("no values", {})).toBe("no values");
  });
});
