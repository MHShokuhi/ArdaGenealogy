import { describe, expect, it } from "vitest";
import { parseDate } from "../scripts/lib/dates.mjs";

describe("parseDate estimated prefixes", () => {
  it.each(["c. 500", "ca. 500", "est 500", "about 500", "C. 500"])(
    "marks %s as estimated and keeps the year",
    (value) => {
      const parsed = parseDate(value);
      expect(parsed?.year).toBe(500);
      expect(parsed?.estimated).toBe(true);
    },
  );

  it("marks a day-month-year date with c. prefix as estimated", () => {
    const parsed = parseDate("c. 12 Jan 500");
    expect(parsed?.year).toBe(500);
    expect(parsed?.day).toBe(12);
    expect(parsed?.estimated).toBe(true);
  });

  it("leaves plain years unestimated", () => {
    const parsed = parseDate("500");
    expect(parsed?.year).toBe(500);
    expect(parsed?.estimated).toBe(false);
  });

  it("canonicalizes upper-case GEDCOM months", () => {
    expect(parseDate("12 SEP 500")?.month).toBe("Sep");
    expect(parseDate("12 SEPTEMBER 500")?.month).toBe("Sep");
  });

  it.each(["ABT 500", "BEF 500", "AFT 500", "FROM 500", "TO 500", "BET 500 AND 600"])(
    "keeps the year for the GEDCOM qualifier %s",
    (value) => {
      expect(parseDate(value)?.year).toBe(500);
    },
  );

  it("keeps the first year of a FROM ... TO range and the raw text", () => {
    const parsed = parseDate("FROM 500 TO 600");
    expect(parsed?.year).toBe(500);
    expect(parsed?.raw).toBe("FROM 500 TO 600");
  });

  it("marks ABT as estimated", () => {
    expect(parseDate("ABT 500")?.estimated).toBe(true);
  });

  it("keeps unparsable text as raw with no year", () => {
    const parsed = parseDate("late autumn");
    expect(parsed?.year).toBeNull();
    expect(parsed?.raw).toBe("late autumn");
    expect(parseDate(undefined)).toBeNull();
    expect(parseDate("")).toBeNull();
  });
});
