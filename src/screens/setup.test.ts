import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("window", {});
const { checkNewPreset, examTimeLabel } = await import("./setup");

describe("checkNewPreset", () => {
  it("accepts a new whole number of minutes from 1 to 99", () => {
    expect(checkNewPreset("20", [1, 5])).toEqual({ minutes: 20 });
    expect(checkNewPreset("٢٠", [1, 5])).toEqual({ minutes: 20 });
  });

  it("rejects empty, zero and too many minutes", () => {
    expect(checkNewPreset("", [])).toEqual({ error: "errorMinutesRange" });
    expect(checkNewPreset("0", [])).toEqual({ error: "errorMinutesRange" });
    expect(checkNewPreset("150", [])).toEqual({ error: "errorMinutesRange" });
  });

  it("rejects a time that is already there", () => {
    expect(checkNewPreset("5", [1, 5])).toEqual({ error: "errorDuplicate" });
  });

  it("rejects a ninth quick time", () => {
    expect(checkNewPreset("50", [1, 2, 3, 4, 5, 6, 7, 8])).toEqual({ error: "errorTooMany" });
  });
});

describe("examTimeLabel", () => {
  it("shows hours only when needed", () => {
    expect(examTimeLabel(25 * 60)).toBe("25:00");
    expect(examTimeLabel(90 * 60)).toBe("1:30:00");
  });
});
