// Entry point: builds the app and wires screens, controls, timer engine and settings together.
// Fonts are bundled so the app works without internet. Kufi only covers Arabic letters,
// so digits and Latin text keep using Baloo 2 (daily) or Segoe UI (exam) in both languages.
import "@fontsource/baloo-2/400.css";
import "@fontsource/baloo-2/500.css";
import "@fontsource/noto-kufi-arabic/arabic-400.css";
import "@fontsource/noto-kufi-arabic/arabic-500.css";
import "@fontsource/noto-kufi-arabic/arabic-600.css";
import "./styles/theme.css";
import "./styles/controls.css";
import "./styles/daily.css";
import "./styles/exam.css";
import "./styles/setup.css";
import "./styles/small.css"; // last: overrides the others on small screens

import { canFullscreen, isFullscreen, setFullscreen, toggleFullscreen } from "./fullscreen";
import { playChime, unlockAudio } from "./sound";
import { keepScreenAwake } from "./wake-lock";
import { setLanguage, t } from "./i18n";
import { createDailyScreen } from "./screens/daily";
import { createExamScreen } from "./screens/exam";
import { examTimeLabel, openSetup } from "./screens/setup";
import { loadSettings, saveSettings, type ExamPreset, type Mode, type Settings } from "./settings";
import { CountdownTimer } from "./timer-engine";

const ICON_FULLSCREEN = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/></svg>`;
const ICON_EXIT_FULLSCREEN = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v4a1 1 0 0 1-1 1H4M20 9h-4a1 1 0 0 1-1-1V4M15 20v-4a1 1 0 0 1 1-1h4M4 15h4a1 1 0 0 1 1 1v4"/></svg>`;
const ICON_MOON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`;
const ICON_GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
const ICON_SUN = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `<div class="screen-host"></div><div class="chrome"></div><div class="overlay"></div>`;
const host = app.querySelector<HTMLElement>(".screen-host")!;
const chrome = app.querySelector<HTMLElement>(".chrome")!;
const overlay = app.querySelector<HTMLElement>(".overlay")!;

let settings: Settings;
let timer = new CountdownTimer();
let cleanupScreen: () => void = () => {};
/** Closes the settings panel; null while it is closed. */
let closeSetup: (() => void) | null = null;

function update(changes: Partial<Settings>): void {
  settings = { ...settings, ...changes };
  saveSettings(settings);
}

/** The mode switch and the corner buttons. Rebuilt when the language or theme changes. */
function renderChrome(): void {
  const dark = settings.theme === "dark";
  const full = document.documentElement.classList.contains("is-fullscreen");
  const fullLabel = full ? t("exitFullscreen") : t("fullscreen");
  chrome.innerHTML = `
    <nav class="mode-switch" aria-label="${t("mode")}">
      <button data-mode="daily" aria-pressed="${settings.mode === "daily"}">${t("modeDaily")}</button>
      <button data-mode="exam" aria-pressed="${settings.mode === "exam"}">${t("modeExam")}</button>
    </nav>
    <div class="corner-buttons">
      <button class="corner-btn" data-action="setup" aria-label="${t("settings")}" title="${t("settings")}">${ICON_GEAR}</button>
      <button class="corner-btn" data-action="theme" aria-label="${dark ? t("lightMode") : t("darkMode")}" title="${dark ? t("lightMode") : t("darkMode")}">${dark ? ICON_SUN : ICON_MOON}</button>
      <button class="corner-btn lang-btn" data-action="language" aria-label="${t("switchLanguage")}" title="${t("switchLanguage")}">${t("switchLanguageShort")}</button>
      ${
        canFullscreen
          ? `<button class="corner-btn" data-action="fullscreen" aria-label="${fullLabel}" title="${fullLabel} (F)">${full ? ICON_EXIT_FULLSCREEN : ICON_FULLSCREEN}</button>`
          : ""
      }
    </div>`;
}

/** Builds the screen for the current mode around the existing timer (keeps its time). */
function renderScreen(): void {
  cleanupScreen();
  cleanupScreen =
    settings.mode === "daily"
      ? createDailyScreen(host, timer, {
          label: settings.activityLabel.trim() || t("activityLabel"),
          presetMinutes: settings.dailyPresets,
        })
      : createExamScreen(host, timer, {
          subject: settings.examSubject.trim() || t("examDefaultSubject"),
          grade: settings.examGrade.trim(),
          presets: settings.examPresets.map((p) => ({
            label: `${p.subject || t("examDefaultSubject")}${p.grade ? ` · ${p.grade}` : ""} · ${examTimeLabel(p.seconds)}`,
            seconds: p.seconds,
            color: "var(--accent-strong)",
            onPick: () => {
              update({ examSubject: p.subject, examGrade: p.grade });
              renderScreen();
            },
          })),
        });
}

/** Loads a saved exam: exam mode, its subject and grade in the header, and its time. */
function useExam(preset: ExamPreset): void {
  if (settings.mode !== "exam") showMode("exam");
  update({ examSubject: preset.subject, examGrade: preset.grade });
  timer.setDuration(preset.seconds);
  renderScreen();
}

function showSetup(): void {
  if (closeSetup || timer.snapshot.state === "running") return;
  closeSetup = openSetup(overlay, {
    getSettings: () => settings,
    update: (changes) => {
      update(changes);
      renderScreen(); // show the new label, subject or presets behind the panel right away
    },
    useExam,
    onClose: () => {
      closeSetup = null;
      chrome.querySelector<HTMLElement>('[data-action="setup"]')?.focus();
    },
  });
}

/** Switches mode with a fresh timer, starting from the last time used in that mode. */
function showMode(mode: Mode): void {
  timer.dispose();
  update({ mode });
  timer = new CountdownTimer();
  timer.setDuration(mode === "daily" ? settings.dailySeconds : settings.examSeconds);

  timer.subscribe(({ state, totalMs }) => {
    app.dataset.state = state;
    keepScreenAwake(state === "running");
    // Remember a newly set time, so it is there next time the app opens.
    const seconds = Math.round(totalMs / 1000);
    const key = mode === "daily" ? "dailySeconds" : "examSeconds";
    if (state === "idle" && seconds > 0 && settings[key] !== seconds) update({ [key]: seconds });
  });

  timer.onFinish(() => {
    if (settings.sound) playChime(mode);
  });

  renderChrome();
  renderScreen();
}

/** Fullscreen on/off, then redraw the corner button so its icon matches. */
async function changeFullscreen(on?: boolean): Promise<void> {
  try {
    if (on === undefined) await toggleFullscreen();
    else await setFullscreen(on);
  } catch (error) {
    console.error("Fullscreen failed", error);
  }
  renderChrome();
}

// Fullscreen can also end another way (e.g. Windows itself): keep the icon in step.
window.addEventListener("resize", () => {
  void isFullscreen().then((full) => {
    if (full === document.documentElement.classList.contains("is-fullscreen")) return;
    document.documentElement.classList.toggle("is-fullscreen", full);
    renderChrome();
  });
});

// Sound may only start after a click or key press, so get it ready on the first one.
const readySound = () => {
  if (settings?.sound) unlockAudio();
};
document.addEventListener("pointerdown", readySound);
document.addEventListener("keydown", readySound);

function applyTheme(): void {
  document.documentElement.dataset.theme = settings.theme;
}

chrome.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!btn) return;
  btn.blur();
  if (btn.dataset.mode) {
    if (btn.dataset.mode !== settings.mode) showMode(btn.dataset.mode as Mode);
    return;
  }
  switch (btn.dataset.action) {
    case "theme":
      update({ theme: settings.theme === "dark" ? "light" : "dark" });
      applyTheme();
      renderChrome();
      break;
    case "language":
      update({ language: settings.language === "ar" ? "en" : "ar" });
      setLanguage(settings.language);
      renderChrome();
      renderScreen();
      break;
    case "fullscreen":
      void changeFullscreen();
      break;
    case "setup":
      showSetup();
      break;
  }
});

// Keyboard shortcuts:
//   Space = start/pause, R = reset, F or F11 = fullscreen on/off, Esc = leave fullscreen.
// They use e.code (the physical key), not e.key (the letter typed), so they work the
// same with an English or Arabic keyboard layout: on Arabic, R types "ق".
// During a running exam Space and R do nothing (exam lock): use the buttons.
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (e.target instanceof HTMLInputElement) return; // typing a time: the boxes handle their own keys
  if (closeSetup) return; // the settings panel handles its own keys (Esc closes it)

  switch (e.code) {
    case "KeyF":
    case "F11":
      e.preventDefault();
      void changeFullscreen();
      return;
    case "Escape":
      if (document.documentElement.classList.contains("is-fullscreen")) void changeFullscreen(false);
      return;
    case "Space":
    case "KeyR":
      e.preventDefault();
      if (settings.mode === "exam" && timer.snapshot.state === "running") return;
      if (e.code === "Space") timer.toggle();
      else timer.reset();
  }
});

async function start(): Promise<void> {
  settings = await loadSettings();
  setLanguage(settings.language);
  applyTheme();
  showMode(settings.mode);
}

void start();

// Development only (not in the installed app): lets tests set short times from the console.
if (import.meta.env.DEV) {
  Object.assign(window, { __timer: () => timer });
}
