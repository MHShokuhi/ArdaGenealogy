import { describe, expect, it } from "vitest";
import { personCard, personChip } from "../src/components/person";
import { DICTIONARIES } from "../src/i18n";
import { renderAbout } from "../src/views/about";
import { renderGuide } from "../src/views/guide";
import { renderHome } from "../src/views/home";
import { renderLayout } from "../src/views/layout";
import { renderNotFound } from "../src/views/notfound";
import { renderTreePage } from "../src/views/tree";
import { makeManifest, makeTree } from "./fixtures";

const tree = makeTree();
const HOSTILE = `"><script>alert(1)</script>`;

function expectNoBreakout(markup: string): void {
  expect(markup).not.toContain(HOSTILE);
  expect(markup).not.toContain("<script>");
}

function withDictionary(entries: Record<string, string>, run: () => void): void {
  const dictionary = DICTIONARIES.en;
  const saved = new Map<string, string | undefined>();
  for (const key of Object.keys(entries)) saved.set(key, dictionary[key]);
  Object.assign(dictionary, entries);
  try {
    run();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete dictionary[key];
      else dictionary[key] = value;
    }
  }
}

describe("person card", () => {
  it("renders names, dates, relations and an Arda link", () => {
    const elrond = tree.people["eldar:p:elrond"];
    expect(elrond).toBeDefined();
    const html = personCard(elrond!, tree, "fa");
    expect(html).toContain('id="p-eldar:p:elrond"');
    expect(html).toContain("Elrond");
    expect(html).toContain("Lord of Rivendell");
    expect(html).toContain("د۱ ۵۳۲");
    expect(html).toContain("شایر");
    expect(html).toContain("The Shire");
    expect(html).toContain('class="place-link" href="https://arda.ir/shire/"');
    expect(html).toContain("https://arda.ir/elrond/");
    expect(html).toContain('data-person-target="eldar:p:arwen"');
    expect(html).toContain("data-collapse-toggle");
    for (const label of ["تولد", "محل تولد", "تبار", "محل مرگ"]) {
      expect(html).toContain(label);
    }
  });

  it("renders Persian names, sourceless notes and a person without relations", () => {
    const elrond = tree.people["eldar:p:elrond"]!;
    const lonely = {
      ...elrond,
      nameFa: "الروند",
      noteIds: ["note-2"],
      parents: [],
      spouses: [],
      children: [],
    };
    const customTree = {
      ...tree,
      people: { ...tree.people, [lonely.key]: lonely },
      notes: { ...tree.notes, "note-2": { id: "note-2", fa: "ف", en: "e", sources: [] } },
    };
    const html = personCard(lonely, customTree, "fa");
    expect(html).toContain("الروند");
    expect(html).not.toContain("note-sources");
    expect(html).toContain('class="muted small"');
    expect(personChip("missing", customTree, "fa")).toBe("");
    expect(personChip("eldar:p:elrond", customTree, "fa")).toContain("الروند");
    expect(personChip("eldar:p:elrond", customTree, "en")).toContain("Elrond");
  });

  it("renders a death date and place", () => {
    const elrond = tree.people["eldar:p:elrond"];
    const html = personCard(
      {
        ...elrond!,
        death: { era: "FA", raw: "600", year: 600, day: null, month: null, estimated: false },
        deathPlace: "Grey Havens",
      },
      tree,
      "fa",
    );
    expect(html).toContain("محل مرگ");
    expect(html).toContain("Grey Havens");
  });

  it("shows a placeholder when no Arda entry is known", () => {
    const elwing = tree.people["eldar:p:elwing"];
    const html = personCard(elwing!, tree, "en");
    expect(html).toContain("is-missing");
    expect(html).toContain("Encyclopedia entry: to be added");
  });

  it("renders lineage notes with sources", () => {
    const arwen = tree.people["eldar:p:arwen"];
    const html = personCard(arwen!, tree, "en");
    expect(html).toContain("lineage-notes");
    expect(html).toContain("An English note.");
    expect(html).toContain("https://tolkiengateway.net/wiki/Arwen");
    expect(personCard(arwen!, tree, "fa")).toContain("یادداشت‌ها");
  });

  it("exposes badge meanings to assistive tech instead of title only", () => {
    const elrond = tree.people["eldar:p:elrond"];
    const pending = personCard(elrond!, tree, "fa");
    expect(pending).toContain('class="name-pending"');
    expect(pending).toContain('class="sr-only"');

    const badged = personCard({ ...elrond!, unnamed: true, noteIds: ["note-1"] }, tree, "en");
    expect(badged).toContain('<span aria-hidden="true">?</span>');
    expect(badged.match(/class="sr-only"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it("escapes data from the source files", () => {
    const arwen = tree.people["eldar:p:arwen"];
    const html = personCard({ ...arwen!, name: '<img src=x onerror="alert(1)">' }, tree, "en");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("drops unsafe link schemes", () => {
    const elrond = tree.people["eldar:p:elrond"];
    const html = personCard(
      { ...elrond!, ardaUrl: "javascript:alert(1)", birthPlaceUrl: "javascript:alert(2)" },
      tree,
      "en",
    );
    expect(html).not.toContain("javascript:");
    expect(html).toContain("Encyclopedia entry: to be added");
    expect(html).not.toContain('class="place-link"');
  });
});

describe("tree page", () => {
  it("renders the toolbar, generations, family groups and search", () => {
    const html = renderTreePage(tree, "fa");
    expect(html).toContain('id="tree-search"');
    expect(html).toContain('data-action="reset"');
    expect(html).toContain('data-action="expand-all"');
    expect(html).toContain('data-action="collapse-all"');
    expect(html).toContain('id="gen-c1-0"');
    expect(html).toContain('id="gen-c1-1"');
    expect(html).toContain('id="genealogy-top"');
    expect(html).toContain("بنیان‌گذاران");
    expect(html).toContain("فرزندان");
    expect(html).toContain("data-generation-jump");
  });

  it("only offers generation jumps that exist on the page", () => {
    const base = tree.components[0]!;
    const fragment = {
      ...base,
      id: "c9",
      size: 1,
      generations: [{ ...base.generations[0]!, index: 0 }],
    };
    const html = renderTreePage({ ...tree, components: [base, fragment] }, "fa");
    const values = [...html.matchAll(/<option value="(gen-[^"]+)"/g)].map((match) => match[1]);
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(html).toContain(`id="${value}"`);
    expect(values.some((value) => value?.startsWith("gen-c9-"))).toBe(false);
  });

  it("lists only the eras a tree actually uses, and hides an empty legend", () => {
    expect(renderTreePage(tree, "fa")).toContain("era-legend");
    const noEras = { ...tree, stats: { ...tree.stats, eras: [] } };
    expect(renderTreePage(noEras, "fa")).not.toContain("era-legend");
  });

  it("renders scattered branches separately", () => {
    const lone = {
      ...tree,
      components: [
        tree.components[0]!,
        {
          id: "c2",
          leadKey: "eldar:p:arwen",
          fa: "آروین",
          en: "Arwen",
          size: 1,
          generations: [
            {
              index: 0,
              groups: [
                {
                  id: "c2:g0:roots",
                  familyKey: null,
                  parentKeys: [],
                  childKeys: ["eldar:p:arwen"],
                  unknownParents: false,
                },
              ],
            },
          ],
        },
      ],
    };
    const html = renderTreePage(lone, "fa");
    expect(html).toContain("شاخه‌های پراکنده");
    expect(html).toContain('id="p-eldar:p:arwen"');
  });

  it("labels unknown-parent groups, skips empty stats and renders fragment heads", () => {
    const base = tree.components[0]!;
    const rich = {
      ...tree,
      stats: { ...tree.stats, ardaLinks: 0, notedPeople: 0 },
      components: [
        {
          ...base,
          generations: [
            {
              index: 0,
              groups: [
                {
                  id: "g-root",
                  familyKey: null,
                  parentKeys: [],
                  childKeys: ["eldar:p:missing-person"],
                  unknownParents: false,
                },
                {
                  id: "g-unknown",
                  familyKey: "eldar:f:F9",
                  parentKeys: ["eldar:p:elrond"],
                  childKeys: ["eldar:p:arwen"],
                  unknownParents: true,
                },
              ],
            },
          ],
        },
        {
          ...base,
          id: "c-single",
          size: 1,
          generations: [
            {
              index: 0,
              groups: [
                {
                  id: "s",
                  familyKey: null,
                  parentKeys: [],
                  childKeys: ["eldar:p:arwen"],
                  unknownParents: false,
                },
              ],
            },
          ],
        },
        {
          ...base,
          id: "c-pair",
          size: 2,
          generations: [
            {
              index: 0,
              groups: [
                {
                  id: "pair",
                  familyKey: null,
                  parentKeys: [],
                  childKeys: ["eldar:p:arwen", "eldar:p:elwing"],
                  unknownParents: false,
                },
              ],
            },
          ],
        },
      ],
    };
    const html = renderTreePage(rich, "fa");
    expect(html).toContain("بنیان‌گذاران و پیوندهای ازدواج");
    expect(html).toContain("شاخه‌های پراکنده");
    expect(html).toContain("فرزندان با والدین ناشناس");
    expect(html).toContain("fragment fragment--single");
    expect(html).toContain("fragment-head");
    expect(html).not.toContain("پیوند فرهنگنامه");
    expect(renderTreePage(rich, "en")).toContain("Main branch");
  });

  it("escapes component labels and group ids in attributes", () => {
    const base = tree.components[0]!;
    const hostile = {
      ...tree,
      components: [
        {
          ...base,
          fa: 'x"><script>alert(1)</script>',
          generations: base.generations.map((generation) => ({
            ...generation,
            groups: generation.groups.map((group) => ({
              ...group,
              id: `${group.id}" onmouseover="alert(1)`,
            })),
          })),
        },
      ],
    };
    const html = renderTreePage(hostile, "fa");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain('onmouseover="alert(1)"');
    expect(html).toContain("&quot;");
  });
});

describe("home page", () => {
  it("renders a tree card and the global search", () => {
    const html = renderHome(makeManifest(), "fa");
    expect(html).toContain('id="home-search"');
    expect(html).toContain('data-search-scope="global"');
    expect(html).toContain("#/tree/eldar");
    expect(html).toContain("الف‌ها");
    expect(html).toContain("tree-card--eldar");
  });

  it("marks the combined tree with its hint and CTA", () => {
    const manifest = makeManifest();
    const combined = {
      ...manifest,
      trees: manifest.trees.map((item) => ({ ...item, combined: true })),
    };
    const html = renderHome(combined, "en");
    expect(html).toContain("tree-card--combined");
    expect(html).toContain("Global search and the complete tree of Arda");
    expect(html).toContain("Everything in one place");
  });
});

describe("static pages", () => {
  it("renders every guide section", () => {
    const html = renderGuide("en");
    for (const heading of [
      "Search",
      "Opening and closing",
      "Reset",
      "Dates and eras",
      "Lineage notes",
      "External links",
      "On a phone",
      "The data",
      "Contributing",
    ]) {
      expect(html).toContain(heading);
    }
  });

  it("renders the about page with sources and licences, without host or stack ads", () => {
    const html = renderAbout("fa");
    expect(html).toContain("arda.ir");
    expect(html).toContain("tolkiengateway.net");
    expect(html).toContain("encyclopedia-of-arda.com");
    expect(html).toContain("CC BY-SA 4.0");
    expect(html).toContain("به‌زودی");
    expect(html).toContain("نشانی انتشار تنظیم نشده است");
    expect(html).not.toContain("genealogy-dev");
    expect(html).not.toContain("Cloudflare");
    expect(html).not.toContain("GitHub Pages");
    expect(html).not.toContain("Vite");
    expect(html).not.toContain("TypeScript");
  });

  it("renders a not-found page", () => {
    expect(renderNotFound("fa")).toContain("پیدا نشد");
    expect(renderNotFound("en")).toContain("not found");
  });

  it("renders the shared shell", () => {
    const html = renderLayout({ locale: "en", active: "guide", content: "<p>Body</p>" });
    expect(html).toContain('class="skip-link"');
    expect(html).toContain('href="#/guide"');
    expect(html).toContain('data-locale="fa"');
    expect(html).toContain('data-locale="en"');
    expect(html).toContain("<p>Body</p>");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Middle-earth Genealogy Project");
    expect(html).toContain("footer-logo");
  });
});

describe("hostile strings", () => {
  it("home: escapes manifest tree fields", () => {
    const manifest = makeManifest();
    const hostile = {
      ...manifest.trees[0]!,
      fa: HOSTILE,
      en: HOSTILE,
      faDesc: HOSTILE,
      enDesc: HOSTILE,
      theme: HOSTILE,
    };
    const markup = renderHome({ ...manifest, trees: [hostile] }, "en");
    expectNoBreakout(markup);
    expect(markup).toContain("&quot;");
  });

  it("tree: escapes meta, component, person, note and group fields", () => {
    const arwen = tree.people["eldar:p:arwen"]!;
    const component = tree.components[0]!;
    const generation = component.generations[1]!;
    const group = generation.groups[0]!;
    const markup = renderTreePage(
      {
        ...tree,
        meta: {
          ...tree.meta,
          fa: HOSTILE,
          en: HOSTILE,
          faDesc: HOSTILE,
          enDesc: HOSTILE,
          theme: HOSTILE,
        },
        notes: {
          "note-1": {
            ...tree.notes["note-1"]!,
            fa: HOSTILE,
            en: HOSTILE,
            sources: [{ label: HOSTILE, url: HOSTILE }],
          },
        },
        people: {
          ...tree.people,
          [arwen.key]: {
            ...arwen,
            name: HOSTILE,
            nameFa: HOSTILE,
            title: HOSTILE,
            aliases: [HOSTILE],
            birthPlace: HOSTILE,
            birthPlaceFa: HOSTILE,
            birthPlaceUrl: HOSTILE,
            deathPlace: HOSTILE,
            ardaUrl: HOSTILE,
          },
        },
        components: [
          {
            ...component,
            fa: HOSTILE,
            en: HOSTILE,
            generations: [{ ...generation, groups: [{ ...group, id: HOSTILE }] }],
          },
        ],
      },
      "en",
    );
    expectNoBreakout(markup);
    expect(markup).toContain("&quot;");
  });

  it("guide: escapes hostile translation strings", () => {
    withDictionary(
      { "guide.title": HOSTILE, "guide.search.title": HOSTILE, "guide.search.example": HOSTILE },
      () => {
        expectNoBreakout(renderGuide("en"));
      },
    );
  });

  it("about: escapes hostile translation strings", () => {
    withDictionary(
      {
        "about.title": HOSTILE,
        "about.lead": HOSTILE,
        "about.project.body": HOSTILE,
        "about.link.source": HOSTILE,
      },
      () => {
        expectNoBreakout(renderAbout("en"));
      },
    );
  });

  it("notfound: escapes hostile translation strings", () => {
    withDictionary(
      { "notfound.title": HOSTILE, "notfound.body": HOSTILE, "notfound.home": HOSTILE },
      () => {
        expectNoBreakout(renderNotFound("en"));
      },
    );
  });

  it("layout: escapes hostile translation strings in text and attributes", () => {
    withDictionary(
      {
        "site.name": HOSTILE,
        "site.tagline": HOSTILE,
        "nav.menu": HOSTILE,
        "nav.guide": HOSTILE,
        "lang.fa": HOSTILE,
        "footer.credit": HOSTILE,
      },
      () => {
        const markup = renderLayout({ locale: "en", active: "guide", content: "<p>Body</p>" });
        expectNoBreakout(markup);
        expect(markup).toContain("&quot;");
      },
    );
  });
});
