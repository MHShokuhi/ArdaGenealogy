export interface GedcomNode {
  tag: string;
  value: string;
  xref: string | null;
  children: GedcomNode[];
}

export function parseGedcom(source: string): GedcomNode[];
export function child(node: GedcomNode | undefined, tag: string): GedcomNode | undefined;
export function children(node: GedcomNode | undefined, tag: string): GedcomNode[];
export function childValue(node: GedcomNode | undefined, tag: string): string | undefined;
export function xrefId(node: GedcomNode): string;
export function readNames(
  record: GedcomNode,
  fallback?: (record: GedcomNode) => string,
): { name: string; aliases: string[]; title: string | null; unnamed: boolean };
