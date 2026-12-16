import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("window", {});
const { cleanDailyPresets, defaultSettings, sanitizeSettings } = await import("./settings");

describe("settings", () => {
  const defaults = defaultSettings("en-US");

  it("starts in Arabic when Windows is set to Arabic", () => {
    expect(defaultSettings("ar-OM").language).toBe("ar");
    expect(defaultSettings("en-GB").language).toBe("en");
  });

  it("is silent by default", () => {
    expect(defaults.sound).toBe(false);
    expect(sanitizeSettings({ sound: "yes" }, defaults).sound).toBe(false);
  });

  it("keeps valid saved settings", () => {
    const saved = {
      language: "ar",
      theme: "dark",
      mode: "exam",
      dailySeconds: 600,
      examSeconds: 7200,
      activityLabel: "Silent reading",
      dailyPresets: [2, 4, 20],
      examSubject: "Science quiz",
      examGrade: "Grade 8",
      examPresets: [{ id: "a1", subject: "Weekly quiz", grade: "8B", seconds: 1500 }],
      sound: true,
    };
    expect(sanitizeSettings(saved, defaults)).toEqual(saved);
  });

  it("uses defaults for nothing saved yet, and for settings saved by an older version", () => {
    expect(sanitizeSettings(null, defaults)).toEqual(defaults);
    expect(sanitizeSettings({ language: "ar" }, defaults)).toEqual({ ...defaults, language: "ar" });
  });

  it("replaces broken values one by one", () => {
    const saved = { language: "fr", theme: "dark", mode: 3, dailySeconds: -5, examSeconds: "90", activityLabel: 7 };
    expect(sanitizeSettings(saved, defaults)).toEqual({ ...defaults, theme: "dark" });
  });

  it("cuts texts that are too long", () => {
    const s = sanitizeSettings({ examSubject: "x".repeat(200) }, defaults);
    expect(s.examSubject).toHaveLength(60);
  });

  it("drops broken saved exams and keeps the good ones", () => {
    const s = sanitizeSettings(
      {
        examPresets: [
          { id: "ok", subject: "Math", grade: "", seconds: 3600 },
          { id: "bad-time", subject: "Art", grade: "", seconds: 0 },
          { subject: "no id", grade: "", seconds: 60 },
          "nonsense",
        ],
      },
      defaults,
    );
    expect(s.examPresets).toEqual([{ id: "ok", subject: "Math", grade: "", seconds: 3600 }]);
  });
});

describe("cleanDailyPresets", () => {
  it("keeps whole minutes 1–99, removes repeats and sorts them", () => {
    expect(cleanDailyPresets([10, 3, 3, 0, 150, 2.5, 1], [])).toEqual([1, 3, 10]);
  });

  it("keeps at most 8", () => {
    expect(cleanDailyPresets([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [])).toHaveLength(8);
  });

  it("allows an empty list (no quick time buttons)", () => {
    expect(cleanDailyPresets([], [1, 5])).toEqual([]);
  });
});
