import type { TreeId } from "../shared/contract.mjs";

export type * from "../shared/contract.mjs";

export const TREE_IDS = [
  "eldar",
  "atanatari",
  "atani",
  "casari",
  "periandi",
  "arda",
] as const satisfies readonly TreeId[];
