import { describe, expect, it } from "vitest";
import ar from "./ar.json";
import en from "./en.json";
import { t } from "./index";

describe("translations", () => {
  it("has an Arabic text for every English text", () => {
    const missing = Object.keys(en).filter((key) => !(key in ar));
    expect(missing).toEqual([]);
  });

  it("fills in placeholders with Western digits", () => {
    expect(t("started", { time: "08:30" }, "en")).toBe("Started 08:30");
    expect(t("started", { time: "08:30" }, "ar")).toBe("البداية 08:30");
  });

  it("uses the right Arabic word for minutes after each number", () => {
    expect(t("minutesRemaining", { n: 30 }, "ar")).toBe("متبقي 30 دقيقة");
    expect(t("minutesRemaining", { n: 10 }, "ar")).toBe("متبقي 10 دقائق");
    expect(t("minutesRemaining", { n: 5 }, "ar")).toBe("متبقي 5 دقائق");
    expect(t("minutesRemaining", { n: 10 }, "en")).toBe("10 minutes remaining");
  });
});
