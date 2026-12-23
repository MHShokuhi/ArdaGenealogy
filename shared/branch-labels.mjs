/**
 * Bilingual labels for tree components. They travel inside the generated
 * JSON (like tree names and lineage notes), so both languages are written at
 * build time; UI chrome copy lives in src/i18n.ts.
 */

/** @type {Record<string, [string, string]>} */
export const NATION_LABELS = {
  elf: ["الف‌ها", "Elves"],
  man: ["آدم‌ها", "Men"],
  gondorian: ["گوندوری‌ها", "Gondorians"],
  numenorean: ["دونه‌داین", "Dúnedain"],
  arnorian: ["آرنوری‌ها", "Arnorians"],
  rohirrim: ["روهیریم", "Rohirrim"],
  hobbit: ["هابیت‌ها", "Hobbits"],
  dwarf: ["دورف‌ها", "Dwarves"],
  "half-elf": ["نیمه‌الف‌ها", "Half-elves"],
  maiar: ["مایار", "Maiar"],
};

export const MAIN_BRANCH = /** @type {[string, string]} */ (["شاخه اصلی", "Main branch"]);

/**
 * @param {string} nameFa
 * @param {string} name
 * @returns {[string, string]}
 */
export function branchOfLead(nameFa, name) {
  return [`شاخهٔ ${nameFa}`, `Branch of ${name}`];
}
