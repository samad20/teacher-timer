// Control bar: presets, time entry boxes, Start/Pause, Reset.
import { escapeHtml } from "../html";
import { t } from "../i18n";
import { createTimeEntry, type EntryFormat } from "./time-entry";
import type { CountdownTimer, TimerSnapshot } from "../timer-engine";

/** A quick-pick button: "5 min" in daily mode, a saved exam like "Weekly quiz · 25:00" in exam mode. */
export interface Preset {
  label: string;
  seconds: number;
  /** Chip color, a CSS color or var(). */
  color: string;
  /** Called after the time is set (e.g. to also put the saved exam's subject in the header). */
  onPick?: () => void;
}

const ICON_PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>`;
const ICON_RESET = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>`;

/** How long a "click again to confirm" stays armed. */
const CONFIRM_MS = 3000;

export interface ControlsOptions {
  /** Quick-pick buttons above the controls. Leave out or empty for none. */
  presets?: Preset[];
  /**
   * Exam lock: while running, Pause and Reset need a second click within 3 seconds,
   * so one stray click can't stop an exam.
   */
  confirmWhileRunning?: boolean;
  /** Time entry boxes: MM:SS for daily, H:MM:SS for exams. */
  entryFormat: EntryFormat;
}

/**
 * Builds the control bar inside `container` and keeps its buttons in step with the timer.
 * Returns a function that stops it listening to the timer (when the screen is rebuilt).
 */
export function createControls(
  container: HTMLElement,
  timer: CountdownTimer,
  options: ControlsOptions,
): () => void {
  const presets = options.presets ?? [];
  container.classList.add("controls");
  container.innerHTML = `
    ${
      presets.length
        ? `<div class="controls-presets">${presets
            .map(
              (p, i) =>
                `<button class="preset" style="--chip:${escapeHtml(p.color)}" data-preset="${i}">${escapeHtml(p.label)}</button>`,
            )
            .join("")}</div>`
        : ""
    }
    <div class="controls-main">
      <div class="controls-entry"></div>
      <button class="btn-start" data-action="toggle"></button>
      <button class="btn-reset" data-action="reset"></button>
    </div>
    <div class="controls-error" role="alert"></div>`;

  const stopEntry = createTimeEntry(
    container.querySelector(".controls-entry")!,
    container.querySelector(".controls-error")!,
    timer,
    options.entryFormat,
  );

  const toggleBtn = container.querySelector<HTMLButtonElement>(".btn-start")!;
  const resetBtn = container.querySelector<HTMLButtonElement>(".btn-reset")!;
  const presetButtons = container.querySelectorAll<HTMLButtonElement>(".preset");

  let armed: "toggle" | "reset" | null = null;
  let disarmTimer: ReturnType<typeof setTimeout> | undefined;
  let last: TimerSnapshot = timer.snapshot;

  const render = () => {
    const { state, totalMs, remainingMs } = last;
    const running = state === "running";
    const startLabel =
      armed === "toggle"
        ? t("confirmPause")
        : running
          ? t("pause")
          : state === "paused" && remainingMs < totalMs
            ? t("resume")
            : t("start");
    setContent(toggleBtn, `${running ? ICON_PAUSE : ICON_PLAY}<span>${startLabel}</span>`);
    toggleBtn.disabled = state === "finished";
    toggleBtn.classList.toggle("is-armed", armed === "toggle");
    setContent(resetBtn, `${ICON_RESET}<span>${armed === "reset" ? t("confirmReset") : t("reset")}</span>`);
    resetBtn.classList.toggle("is-armed", armed === "reset");
    // Exam lock: a saved exam can't replace the time of an exam that is running.
    presetButtons.forEach((b) => (b.disabled = !!options.confirmWhileRunning && running));
  };

  const disarm = () => {
    armed = null;
    clearTimeout(disarmTimer);
    render();
  };

  /** Returns true when the action may go ahead now. */
  const confirmed = (action: "toggle" | "reset") => {
    if (!options.confirmWhileRunning || timer.snapshot.state !== "running") return true;
    if (armed === action) return true;
    armed = action;
    clearTimeout(disarmTimer);
    disarmTimer = setTimeout(disarm, CONFIRM_MS);
    render();
    return false;
  };

  container.addEventListener("click", (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!target) return;
    target.blur(); // so Space keeps meaning start/pause instead of clicking the button again
    if (target.dataset.preset) {
      const preset = presets[Number(target.dataset.preset)];
      timer.setDuration(preset.seconds);
      preset.onPick?.();
    } else if (target.dataset.action === "toggle" || target.dataset.action === "reset") {
      const action = target.dataset.action;
      if (!confirmed(action)) return;
      armed = null;
      clearTimeout(disarmTimer);
      if (action === "toggle") timer.toggle();
      else timer.reset();
    }
  });

  const stopListening = timer.subscribe((snapshot) => {
    if (snapshot.state !== last.state) {
      armed = null;
      clearTimeout(disarmTimer);
    }
    last = snapshot;
    render();
  });

  return () => {
    stopListening();
    stopEntry();
    clearTimeout(disarmTimer);
  };
}

/**
 * Replaces a button's inside only when it really changes. The timer ticks 10 times
 * a second; redrawing the icon and text every tick would swap the very element under
 * the mouse between press and release, and the browser would then drop the click.
 */
function setContent(button: HTMLButtonElement, html: string): void {
  if (button.dataset.content === html) return;
  button.dataset.content = html;
  button.innerHTML = html;
}

/**
 * While the timer runs, hides the controls and the mouse pointer after a few
 * seconds without mouse movement. Moving the mouse shows them again.
 * Only fades (opacity), so nothing on screen moves.
 */
export function autoHideWhileRunning(screen: HTMLElement, timer: CountdownTimer, delayMs = 2500): () => void {
  let running = false;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const show = () => {
    screen.classList.remove("ui-hidden");
    clearTimeout(hideTimer);
    if (running) {
      hideTimer = setTimeout(() => {
        // Never hide while a button waits for its confirming second click.
        if (screen.querySelector(".is-armed")) show();
        else screen.classList.add("ui-hidden");
      }, delayMs);
    }
  };

  // Clicking also counts as activity, so the controls can't fade away between the
  // two clicks of an exam "click again to pause".
  screen.addEventListener("mousemove", show);
  screen.addEventListener("pointerdown", show);
  const stopListening = timer.subscribe(({ state }) => {
    const nowRunning = state === "running";
    if (nowRunning !== running) {
      running = nowRunning;
      show();
    }
  });

  return () => {
    stopListening();
    clearTimeout(hideTimer);
  };
}
