/**
 * The JSON data contract shared by the build pipeline and the browser app.
 * Runtime code lives elsewhere: this file is declarations only.
 */

export type TreeId = "eldar" | "atanatari" | "atani" | "casari" | "periandi" | "arda";

export interface DateValue {
  era: string | null;
  raw: string;
  year: number | null;
  day: number | null;
  month: string | null;
  estimated: boolean;
}

export interface Person {
  key: string;
  tree: TreeId;
  name: string;
  nameFa?: string;
  aliases: string[];
  title: string | null;
  sex: string;
  nation: string | null;
  unnamed: boolean;
  birth: DateValue | null;
  death: DateValue | null;
  birthPlace: string | null;
  birthPlaceFa?: string;
  birthPlaceUrl?: string;
  deathPlace: string | null;
  deathPlaceFa?: string;
  deathPlaceUrl?: string;
  parents: string[];
  spouses: string[];
  children: string[];
  noteIds: string[];
  ardaUrl: string | null;
}

export interface FamilyGroup {
  id: string;
  familyKey: string | null;
  parentKeys: string[];
  childKeys: string[];
  unknownParents: boolean;
}

export interface Generation {
  index: number;
  groups: FamilyGroup[];
}

export interface Component {
  id: string;
  leadKey: string;
  fa: string;
  en: string;
  size: number;
  generations: Generation[];
}

export interface TreeStats {
  people: number;
  families: number;
  components: number;
  generations: number;
  births: number;
  deaths: number;
  ardaLinks: number;
  notedPeople: number;
  eras: string[];
}

export interface TreeMeta {
  id: TreeId;
  fa: string;
  en: string;
  faDesc: string;
  enDesc: string;
  theme: string;
  combined: boolean;
}

export interface NoteSource {
  label: string;
  url: string;
}

export interface NoteDefinition {
  id: string;
  fa: string;
  en: string;
  sources: NoteSource[];
}

export interface TreeData {
  meta: TreeMeta;
  stats: TreeStats;
  notes: Record<string, NoteDefinition>;
  people: Record<string, Person>;
  components: Component[];
}

export interface ManifestTree extends TreeMeta {
  stats: TreeStats;
}

export interface Manifest {
  source: string;
  generatedBy: string;
  dataHash: string;
  trees: ManifestTree[];
  totals: {
    people: number;
    families: number;
    searchEntries: number;
  };
}

export interface SearchEntry {
  key: string;
  tree: TreeId;
  name: string;
  nameFa?: string;
  aliases: string[];
  title: string | null;
  nation: string | null;
  birth: DateValue | null;
}
