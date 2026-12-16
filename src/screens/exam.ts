// Exam screen: header, progress bar, warnings, "time is up".
import { autoHideWhileRunning, createControls, type Preset } from "../components/controls";
import { t } from "../i18n";
import { displaySeconds, formatClock, type CountdownTimer, type TimerState } from "../timer-engine";

/** Warning banners appear when this many minutes are left. */
export const WARNING_MINUTES = [30, 10, 5];

/** Below this share of time left, the numbers and progress bar turn coral. */
const LOW_FRACTION = 0.2;

export interface ExamOptions {
  subject: string;
  /** Empty hides the grade tag. */
  grade: string;
  /** Saved exams shown as quick-pick buttons. */
  presets: Preset[];
}

const ICON_SCHOOL = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9 12 5 2 9l10 4 10-4v6"/><path d="M6 10.6V16a6 3 0 0 0 12 0v-5.4"/></svg>`;
const ICON_CLOCK = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`;
const ICON_ALERT = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>`;
const ICON_BELL = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>`;

/**
 * When each exam started, kept outside the screen so it survives the screen being
 * rebuilt (for example when switching language during a paused exam).
 */
const startTimes = new WeakMap<CountdownTimer, Date>();

/** Wall-clock time as HH:MM (24-hour, Western digits). */
export function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/**
 * Which warning to show: the smallest threshold that has been reached.
 * Thresholds that are not shorter than the whole exam are skipped, so a
 * 20-minute quiz never says "30 minutes remaining".
 */
export function activeWarning(remainingMs: number, totalMs: number, state: TimerState): number | null {
  if (state === "idle" || state === "finished" || remainingMs <= 0) return null;
  const minutesLeft = Math.ceil(remainingMs / 60_000);
  const reached = WARNING_MINUTES.filter((w) => w * 60_000 < totalMs && minutesLeft <= w);
  return reached.length ? Math.min(...reached) : null;
}

/** Builds the exam screen. Returns a function that stops its clock when the screen is removed. */
export function createExamScreen(root: HTMLElement, timer: CountdownTimer, info: ExamOptions): () => void {
  root.innerHTML = `
    <section class="exam" data-state="idle">
      <header class="exam-header">
        <div class="exam-title">
          <span class="exam-icon">${ICON_SCHOOL}</span>
          <span class="exam-subject" dir="auto"></span>
          <span class="exam-grade" dir="auto"></span>
        </div>
        <div class="exam-now" dir="ltr">${ICON_CLOCK}<span class="exam-now-time"></span></div>
      </header>

      <div class="exam-stage">
        <div class="exam-running">
          <div class="exam-digits" dir="ltr" role="timer" aria-live="off"></div>
          <div class="exam-progress" dir="ltr"><div class="exam-progress-fill"></div></div>
          <div class="exam-times"></div>
          <div class="exam-warning-slot"><div class="exam-warning" role="status">${ICON_ALERT}<span></span></div></div>
        </div>
        <div class="exam-over">
          <span class="exam-bell">${ICON_BELL}</span>
          <div class="exam-over-title">${t("timesUp")}</div>
          <div class="exam-over-sub">${t("pensDown")}</div>
        </div>
      </div>

      <footer class="exam-controls"></footer>
    </section>`;

  const screen = root.querySelector<HTMLElement>(".exam")!;
  const q = <T extends Element = HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  q(".exam-subject").textContent = info.subject;
  q(".exam-grade").textContent = info.grade;
  q(".exam-grade").hidden = !info.grade;

  const digits = q(".exam-digits");
  const fill = q(".exam-progress-fill");
  const times = q(".exam-times");
  const warning = q(".exam-warning");
  const warningText = q(".exam-warning span");
  const nowTime = q(".exam-now-time");

  const stopControls = createControls(q(".exam-controls"), timer, {
    presets: info.presets,
    confirmWhileRunning: true,
    entryFormat: "h:mm:ss",
  });
  const stopAutoHide = autoHideWhileRunning(screen, timer);

  // The wall clock in the header updates on its own, even when the timer is not running.
  const updateNow = () => (nowTime.textContent = clockTime(new Date()));
  updateNow();
  const clockInterval = setInterval(updateNow, 1000);

  let shownWarning: number | null = null;

  const stopListening = timer.subscribe(({ state, totalMs, remainingMs }) => {
    const fraction = totalMs > 0 ? remainingMs / totalMs : 1;
    const low = state !== "idle" && fraction <= LOW_FRACTION;

    digits.textContent = formatClock(displaySeconds(remainingMs), totalMs >= 3_600_000);
    fill.style.width = `${fraction * 100}%`;
    screen.classList.toggle("is-low", low);
    screen.dataset.state = state;

    // "Started 08:30 · Ends 10:00". The end time follows pauses: it is always now + time left.
    if (state === "idle") startTimes.delete(timer);
    else if (!startTimes.has(timer)) startTimes.set(timer, new Date());
    const startedAt = startTimes.get(timer);
    times.textContent =
      state === "idle" || !startedAt
        ? t("duration", { time: formatClock(Math.round(totalMs / 1000), totalMs >= 3_600_000) })
        : `${t("started", { time: clockTime(startedAt) })} · ${t("ends", { time: clockTime(new Date(Date.now() + remainingMs)) })}`;

    const w = activeWarning(remainingMs, totalMs, state);
    if (w !== shownWarning) {
      shownWarning = w;
      warning.classList.toggle("is-visible", w !== null);
      if (w !== null) {
        warningText.textContent = t("minutesRemaining", { n: w });
        // restart the "attention" animation for each new warning
        warning.classList.remove("is-new");
        void warning.offsetWidth;
        warning.classList.add("is-new");
      }
    }
  });

  return () => {
    clearInterval(clockInterval);
    stopListening();
    stopControls();
    stopAutoHide();
  };
}
