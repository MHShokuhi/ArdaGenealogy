import type { Manifest, Person, TreeData } from "../src/types";

function person(partial: Partial<Person> & Pick<Person, "key" | "name">): Person {
  return {
    tree: "eldar",
    aliases: [],
    title: null,
    sex: "U",
    nation: "elf",
    unnamed: false,
    birth: null,
    death: null,
    birthPlace: null,
    deathPlace: null,
    parents: [],
    spouses: [],
    children: [],
    noteIds: [],
    ardaUrl: null,
    ...partial,
  };
}

export function makeTree(): TreeData {
  const elrond = person({
    key: "eldar:p:elrond",
    name: "Elrond",
    title: "Lord of Rivendell",
    nation: "half-elf",
    birth: {
      era: "FA",
      raw: "532",
      year: 532,
      day: null,
      month: null,
      estimated: false,
    },
    birthPlace: "The Shire",
    birthPlaceFa: "شایر",
    birthPlaceUrl: "https://arda.ir/shire/",
    deathPlace: "Grey Havens",
    spouses: ["eldar:p:elwing"],
    children: ["eldar:p:arwen"],
    ardaUrl: "https://arda.ir/elrond/",
  });
  const elwing = person({
    key: "eldar:p:elwing",
    name: "Elwing",
    spouses: ["eldar:p:elrond"],
    children: ["eldar:p:arwen"],
  });
  const arwen = person({
    key: "eldar:p:arwen",
    name: "Arwen",
    aliases: ["Undómiel"],
    title: "Queen of Gondor",
    parents: ["eldar:p:elrond", "eldar:p:elwing"],
    noteIds: ["note-1"],
  });

  return {
    meta: {
      id: "eldar",
      fa: "الف‌ها",
      en: "Elves",
      faDesc: "شجره‌نامهٔ الف‌ها",
      enDesc: "The Elven line",
      theme: "eldar",
      combined: false,
    },
    stats: {
      people: 3,
      families: 1,
      components: 1,
      generations: 2,
      births: 1,
      deaths: 0,
      ardaLinks: 1,
      notedPeople: 1,
      eras: ["FA"],
    },
    notes: {
      "note-1": {
        id: "note-1",
        fa: "یادداشت فارسی.",
        en: "An English note.",
        sources: [{ label: "Tolkien Gateway", url: "https://tolkiengateway.net/wiki/Arwen" }],
      },
    },
    people: { [elrond.key]: elrond, [elwing.key]: elwing, [arwen.key]: arwen },
    components: [
      {
        id: "c1",
        leadKey: elrond.key,
        fa: "شاخه اصلی",
        en: "Main branch",
        size: 3,
        generations: [
          {
            index: 0,
            groups: [
              {
                id: "c1:g0:roots",
                familyKey: null,
                parentKeys: [],
                childKeys: [elwing.key, elrond.key],
                unknownParents: false,
              },
            ],
          },
          {
            index: 1,
            groups: [
              {
                id: "c1:g1:eldar:f:F1",
                familyKey: "eldar:f:F1",
                parentKeys: [elrond.key, elwing.key],
                childKeys: [arwen.key],
                unknownParents: false,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function makeManifest(): Manifest {
  const tree = makeTree();
  return {
    source: "fixture",
    generatedBy: "tests",
    dataHash: "0123456789abcdef",
    trees: [{ ...tree.meta, stats: tree.stats }],
    totals: { people: 3, families: 1, searchEntries: 3 },
  };
}
