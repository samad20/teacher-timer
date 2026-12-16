import { describe, expect, it } from "vitest";
import { activeWarning, clockTime } from "./exam";

const MIN = 60_000;

describe("exam warnings", () => {
  it("shows nothing before the first warning time", () => {
    expect(activeWarning(45 * MIN, 90 * MIN, "running")).toBeNull();
  });

  it("shows 30, then 10, then 5 minutes remaining", () => {
    expect(activeWarning(30 * MIN, 90 * MIN, "running")).toBe(30);
    expect(activeWarning(29 * MIN + 1, 90 * MIN, "running")).toBe(30);
    expect(activeWarning(10 * MIN, 90 * MIN, "running")).toBe(10);
    expect(activeWarning(4 * MIN, 90 * MIN, "running")).toBe(5);
    expect(activeWarning(1_000, 90 * MIN, "running")).toBe(5);
  });

  it("does not show 30 minutes in an exam that is only 20 minutes long", () => {
    expect(activeWarning(20 * MIN, 20 * MIN, "running")).toBeNull();
    expect(activeWarning(10 * MIN, 20 * MIN, "running")).toBe(10);
  });

  it("does not show a warning before starting or after time is up", () => {
    expect(activeWarning(5 * MIN, 5 * MIN, "idle")).toBeNull();
    expect(activeWarning(0, 90 * MIN, "finished")).toBeNull();
  });

  it("keeps the warning while paused", () => {
    expect(activeWarning(8 * MIN, 90 * MIN, "paused")).toBe(10);
  });
});

describe("clockTime", () => {
  it("formats 24-hour HH:MM with Western digits", () => {
    expect(clockTime(new Date(2026, 0, 1, 8, 5))).toBe("08:05");
    expect(clockTime(new Date(2026, 0, 1, 14, 30))).toBe("14:30");
  });
});
