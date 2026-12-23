import { escapeHtml } from "./dom";

/**
 * `html` escapes every interpolation by default; static template text is kept.
 * Strings, numbers and booleans are escaped; null/undefined become ""; arrays
 * concatenate element by element under the same rules.
 * A nested `html` result is a plain string, so wrap it in `raw()` at the call
 * site (or join it first) to avoid double escaping. `raw()` also marks trusted
 * pre-rendered markup, and is the only way to bypass escaping.
 */
export class RawFragment {
  readonly value: string;

  constructor(value: string) {
    this.value = value;
  }

  toString(): string {
    return this.value;
  }
}

export type HtmlValue =
  string | number | boolean | null | undefined | RawFragment | readonly HtmlValue[];

declare const htmlBrand: unique symbol;
/**
 * A string produced by `html`. The brand is type-level only: at runtime it is
 * still a plain escaped string, so nesting it in another `html` template still
 * needs `raw()`.
 */
export type Html = string & { readonly [htmlBrand]: true };

export function raw(value: string | number | null | undefined): RawFragment {
  return new RawFragment(String(value ?? ""));
}

function renderValue(value: HtmlValue): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(renderValue).join("");
  if (value instanceof RawFragment) return value.value;
  return escapeHtml(String(value));
}

export function interpolate(template: string, values: Record<string, HtmlValue>): Html {
  const parts = template.split(/\{(\w+)\}/);
  let out = "";
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index] as string;
    if (index % 2 === 0) {
      out += part;
    } else {
      out += renderValue(values[part] === undefined ? `{${part}}` : values[part]);
    }
  }
  return out as Html;
}

export function html(strings: TemplateStringsArray, ...values: HtmlValue[]): Html {
  let out = strings[0] as string;
  values.forEach((value, index) => {
    out += renderValue(value) + (strings[index + 1] as string);
  });
  return out as Html;
}
