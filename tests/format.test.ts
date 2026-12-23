import { describe, expect, it } from "vitest";
import { eraCode, formatDate, formatNation, formatNumber } from "../src/lib/format";
import type { DateValue } from "../src/types";

function date(partial: Partial<DateValue>): DateValue {
  return {
    era: null,
    raw: "",
    year: null,
    day: null,
    month: null,
    estimated: false,
    ...partial,
  };
}

describe("formatting", () => {
  it("uses Persian digits in Persian", () => {
    expect(formatNumber(1234, "fa")).toContain("۱");
    expect(formatNumber(1234, "en")).toBe("1,234");
  });

  it("formats an era year", () => {
    expect(formatDate(date({ era: "TA", year: 241 }), "en")).toBe("TA 241");
    expect(formatDate(date({ era: "TA", year: 241 }), "fa")).toContain("۲۴۱");
    expect(formatDate(date({ era: "TA", year: 241 }), "fa")).toContain("د۳");
    expect(formatDate(date({ era: "FoA", year: 120 }), "fa")).toContain("د۴");
    expect(eraCode("XX", "fa")).toBe("XX");
  });

  it("formats estimated and exact day dates", () => {
    expect(formatDate(date({ era: "FA", year: 455, estimated: true }), "en")).toBe("c. FA 455");
    expect(formatDate(date({ era: "SR", year: 1290, day: 22, month: "Sep" }), "en")).toBe(
      "SR 22 September 1290",
    );
    expect(formatDate(date({ era: "SR", year: 1290, day: 22, month: "Sep" }), "fa")).toContain(
      "سپتامبر",
    );
  });

  it("accepts upper-case GEDCOM months", () => {
    expect(formatDate(date({ era: "SR", year: 1290, day: 22, month: "SEPTEMBER" }), "en")).toBe(
      "SR 22 September 1290",
    );
    expect(formatDate(date({ era: "SR", year: 1290, day: 22, month: "SEP" }), "fa")).toContain(
      "سپتامبر",
    );
  });

  it("falls back to the raw value and then to unknown", () => {
    expect(formatDate(date({ raw: "before the Sun" }), "en")).toBe("before the Sun");
    expect(formatDate(null, "en")).toBe("Unknown");
    expect(formatDate(null, "fa")).toBe("نامشخص");
  });

  it("covers the remaining fallbacks", () => {
    expect(eraCode(null, "fa")).toBe("");
    expect(eraCode("FA", "en")).toBe("FA");
    expect(eraCode("FA", "fa")).not.toBe("FA");
    expect(formatDate(date({ raw: "" }), "en")).toBe("Unknown");
    expect(formatDate(date({ year: 5, month: "Longmonth" }), "en")).toBe("Longmonth 5");
    expect(formatDate(date({ year: 5, month: "Longmonth" }), "en")).not.toContain("Lon ");
    expect(formatDate(date({ era: "FA", year: 1 }), "en")).toBe("FA 1");
  });

  it("translates nations with a fallback", () => {
    expect(formatNation("hobbit", "fa")).toBe("هابیت");
    expect(formatNation("hobbit", "en")).toBe("Hobbit");
    expect(formatNation("ent", "en")).toBe("ent");
    expect(formatNation(null, "en")).toBe("Unknown");
  });
});
