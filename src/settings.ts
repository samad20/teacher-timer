// Saves and loads settings: language, theme, mode, last times, presets and exam info.
// In the app they go to settings.json in the user's AppData folder (Tauri store plugin).
// In a normal browser during development they go to localStorage instead.
import type { Store } from "@tauri-apps/plugin-store";
import type { Language } from "./i18n";

export type Theme = "light" | "dark";
export type Mode = "daily" | "exam";

/** A saved exam the teacher can reuse, e.g. "Weekly quiz · Grade 8 · 25:00". */
export interface ExamPreset {
  id: string;
  subject: string;
  grade: string;
  seconds: number;
}

export interface Settings {
  language: Language;
  theme: Theme;
  mode: Mode;
  /** Last time set in daily mode, in seconds. */
  dailySeconds: number;
  /** Last time set in exam mode, in seconds. */
  examSeconds: number;
  /** Text in the daily label. Empty means the default ("Group work"). */
  activityLabel: string;
  /** Quick time buttons in daily mode, in minutes. */
  dailyPresets: number[];
  /** Exam header. Empty subject means the default ("Exam"); empty grade is hidden. */
  examSubject: string;
  examGrade: string;
  examPresets: ExamPreset[];
  /** Play a chime when time is up. Off by default (silent). */
  sound: boolean;
}

export const LIMITS = {
  maxSeconds: 10 * 3600,
  maxPresets: 8,
  maxPresetMinutes: 99,
  activityLabel: 40,
  examSubject: 60,
  examGrade: 30,
} as const;

export function defaultSettings(systemLanguage = "en"): Settings {
  return {
    language: systemLanguage.toLowerCase().startsWith("ar") ? "ar" : "en",
    theme: "light",
    mode: "daily",
    dailySeconds: 5 * 60,
    examSeconds: 90 * 60,
    activityLabel: "",
    dailyPresets: [1, 3, 5, 10, 15],
    examSubject: "",
    examGrade: "",
    examPresets: [],
    sound: false,
  };
}

const isValidSeconds = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 && value <= LIMITS.maxSeconds;

const text = (value: unknown, max: number, fallback: string): string =>
  typeof value === "string" ? value.slice(0, max) : fallback;

/** Quick times: whole minutes 1–99, no repeats, smallest first, at most 8. */
export function cleanDailyPresets(value: unknown, fallback: number[]): number[] {
  if (!Array.isArray(value)) return fallback;
  const minutes = value.filter(
    (m): m is number => Number.isInteger(m) && m >= 1 && m <= LIMITS.maxPresetMinutes,
  );
  return [...new Set(minutes)].sort((a, b) => a - b).slice(0, LIMITS.maxPresets);
}

function cleanExamPresets(value: unknown): ExamPreset[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((p): p is Record<string, unknown> => !!p && typeof p === "object")
    .filter((p) => typeof p.id === "string" && isValidSeconds(p.seconds))
    .map((p) => ({
      id: p.id as string,
      subject: text(p.subject, LIMITS.examSubject, ""),
      grade: text(p.grade, LIMITS.examGrade, ""),
      seconds: Math.round(p.seconds as number),
    }))
    .slice(0, LIMITS.maxPresets);
}

/** Turns whatever was saved (maybe old, broken or edited by hand) into valid settings. */
export function sanitizeSettings(raw: unknown, defaults: Settings): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;
  const seconds = (value: unknown, fallback: number) => (isValidSeconds(value) ? Math.round(value) : fallback);
  return {
    language: pick(r.language, ["en", "ar"] as const, defaults.language),
    theme: pick(r.theme, ["light", "dark"] as const, defaults.theme),
    mode: pick(r.mode, ["daily", "exam"] as const, defaults.mode),
    dailySeconds: seconds(r.dailySeconds, defaults.dailySeconds),
    examSeconds: seconds(r.examSeconds, defaults.examSeconds),
    activityLabel: text(r.activityLabel, LIMITS.activityLabel, defaults.activityLabel),
    dailyPresets: cleanDailyPresets(r.dailyPresets, defaults.dailyPresets),
    examSubject: text(r.examSubject, LIMITS.examSubject, defaults.examSubject),
    examGrade: text(r.examGrade, LIMITS.examGrade, defaults.examGrade),
    examPresets: cleanExamPresets(r.examPresets),
    sound: typeof r.sound === "boolean" ? r.sound : defaults.sound,
  };
}

const STORE_FILE = "settings.json";
const KEY = "settings";
// On the web, all sites of one GitHub user share the same localStorage, so use our own name there.
const WEB_KEY = "teacher-timer.settings";
const inApp = "__TAURI_INTERNALS__" in window;
let store: Store | null = null;

export async function loadSettings(): Promise<Settings> {
  const defaults = defaultSettings(navigator.language);
  try {
    if (inApp) {
      const { load } = await import("@tauri-apps/plugin-store");
      store = await load(STORE_FILE, { defaults: {}, autoSave: 300 });
      return sanitizeSettings(await store.get(KEY), defaults);
    }
    return sanitizeSettings(JSON.parse(localStorage.getItem(WEB_KEY) ?? "null"), defaults);
  } catch (error) {
    console.error("Could not load settings, using defaults", error);
    return defaults;
  }
}

/** Saves in the background; a failure never stops the timer. */
export function saveSettings(settings: Settings): void {
  if (inApp) {
    store?.set(KEY, settings).catch((error) => console.error("Could not save settings", error));
  } else {
    try {
      localStorage.setItem(WEB_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error("Could not save settings", error); // storage full or blocked by the browser
    }
  }
}
