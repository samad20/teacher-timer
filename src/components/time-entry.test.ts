import { describe, expect, it } from "vitest";
import { normalizeDigits, parseEntry, splitForEntry } from "./time-entry";

describe("normalizeDigits", () => {
  it("keeps Western digits and drops anything else", () => {
    expect(normalizeDigits("1a2 ")).toBe("12");
  });

  it("turns Arabic-Indic digits from an Arabic keyboard into 0–9", () => {
    expect(normalizeDigits("٢٥")).toBe("25");
    expect(normalizeDigits("۰۹")).toBe("09");
  });
});

describe("parseEntry (daily MM:SS)", () => {
  it("reads minutes and seconds", () => {
    expect(parseEntry({ m: "05", s: "30" }, "mm:ss")).toEqual({ seconds: 330 });
  });

  it("allows up to 99 minutes", () => {
    expect(parseEntry({ m: "99", s: "00" }, "mm:ss")).toEqual({ seconds: 5940 });
  });

  it("treats empty boxes as zero", () => {
    expect(parseEntry({ m: "", s: "45" }, "mm:ss")).toEqual({ seconds: 45 });
  });

  it("rejects seconds above 59 and a total of zero", () => {
    expect(parseEntry({ m: "01", s: "75" }, "mm:ss")).toEqual({ error: "errorSeconds" });
    expect(parseEntry({ m: "00", s: "00" }, "mm:ss")).toEqual({ error: "errorZero" });
    expect(parseEntry({ m: "", s: "" }, "mm:ss")).toEqual({ error: "errorZero" });
  });
});

describe("parseEntry (exam H:MM:SS)", () => {
  it("reads hours, minutes and seconds", () => {
    expect(parseEntry({ h: "1", m: "30", s: "00" }, "h:mm:ss")).toEqual({ seconds: 5400 });
  });

  it("rejects minutes above 59", () => {
    expect(parseEntry({ h: "1", m: "75", s: "00" }, "h:mm:ss")).toEqual({ error: "errorMinutes" });
  });

  it("accepts Arabic-Indic digits", () => {
    expect(parseEntry({ h: "٢", m: "٠٠", s: "٠٠" }, "h:mm:ss")).toEqual({ seconds: 7200 });
  });
});

describe("splitForEntry", () => {
  it("fills MM:SS boxes", () => {
    expect(splitForEntry(300, "mm:ss")).toMatchObject({ m: "05", s: "00" });
    expect(splitForEntry(65, "mm:ss")).toMatchObject({ m: "01", s: "05" });
  });

  it("fills H:MM:SS boxes", () => {
    expect(splitForEntry(5400, "h:mm:ss")).toEqual({ h: "1", m: "30", s: "00" });
    expect(splitForEntry(600, "h:mm:ss")).toEqual({ h: "0", m: "10", s: "00" });
  });
});
