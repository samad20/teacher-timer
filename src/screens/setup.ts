// Setup panel: activity label, quick times, exam subject/grade and saved exams.
// Every change is saved right away and shows on the screen behind the panel.
import { cleanDailyPresets, LIMITS, type ExamPreset, type Settings } from "../settings";
import { normalizeDigits } from "../components/time-entry";
import { escapeHtml } from "../html";
import { t, type TextKey } from "../i18n";
import { formatClock } from "../timer-engine";
import { playChime } from "../sound";

export interface SetupCallbacks {
  getSettings(): Settings;
  /** Saves the changes and refreshes the screen behind the panel. */
  update(changes: Partial<Settings>): void;
  /** Loads a saved exam: switches to exam mode with its subject, grade and time. */
  useExam(preset: ExamPreset): void;
  /** Called after the panel has closed. */
  onClose(): void;
}

const ICON_CLOSE = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`;

/** "1:30:00" for an hour or more, otherwise "25:00". */
export function examTimeLabel(seconds: number): string {
  return formatClock(seconds, seconds >= 3600);
}

/** Checks a new quick time typed in the panel. */
export function checkNewPreset(text: string, existing: number[]): { minutes: number } | { error: TextKey } {
  const digits = normalizeDigits(text);
  const minutes = Number(digits);
  if (!digits || !Number.isInteger(minutes) || minutes < 1 || minutes > LIMITS.maxPresetMinutes) {
    return { error: "errorMinutesRange" };
  }
  if (existing.includes(minutes)) return { error: "errorDuplicate" };
  if (existing.length >= LIMITS.maxPresets) return { error: "errorTooMany" };
  return { minutes };
}

/** Opens the panel inside `host`. Returns a function that closes it. */
export function openSetup(host: HTMLElement, cb: SetupCallbacks): () => void {
  const s = cb.getSettings();
  // A fresh element each time, so listeners from an earlier opening never pile up.
  const panel = document.createElement("div");
  host.replaceChildren(panel);
  panel.innerHTML = `
    <div class="setup-backdrop">
      <div class="setup-card" role="dialog" aria-modal="true" aria-labelledby="setup-title">
        <header class="setup-head">
          <h2 id="setup-title">${t("settings")}</h2>
          <button class="setup-close" data-action="close" aria-label="${t("close")}" title="${t("close")} (Esc)">${ICON_CLOSE}</button>
        </header>

        <section class="setup-section">
          <h3>${t("sectionGeneral")}</h3>
          <div class="setup-sound">
            <label class="setup-switch">
              <input type="checkbox" data-toggle="sound" ${s.sound ? "checked" : ""} />
              <span class="setup-switch-track" aria-hidden="true"></span>
              <span>${t("soundField")}</span>
            </label>
            <button class="setup-btn" data-action="test-sound">${t("soundTest")}</button>
          </div>
        </section>

        <section class="setup-section">
          <h3>${t("sectionDaily")}</h3>
          <label class="setup-field">
            <span>${t("activityLabelField")}</span>
            <input data-field="activityLabel" maxlength="${LIMITS.activityLabel}" dir="auto"
              placeholder="${escapeHtml(t("activityLabel"))}" value="${escapeHtml(s.activityLabel)}" />
          </label>
          <div class="setup-field">
            <span>${t("quickTimes")}</span>
            <div class="setup-chips" data-list="daily"></div>
            <div class="setup-add">
              <input data-new="minutes" inputmode="numeric" maxlength="2" dir="ltr"
                placeholder="${t("minutesPlaceholder")}" aria-label="${t("quickTimes")}" />
              <button class="setup-btn" data-action="add-daily">+ ${t("add")}</button>
            </div>
            <p class="setup-error" data-error="daily" role="alert"></p>
          </div>
        </section>

        <section class="setup-section">
          <h3>${t("sectionExam")}</h3>
          <div class="setup-row">
            <label class="setup-field">
              <span>${t("examSubjectField")}</span>
              <input data-field="examSubject" maxlength="${LIMITS.examSubject}" dir="auto"
                placeholder="${escapeHtml(t("examSubjectPlaceholder"))}" value="${escapeHtml(s.examSubject)}" />
            </label>
            <label class="setup-field setup-field-small">
              <span>${t("examGradeField")}</span>
              <input data-field="examGrade" maxlength="${LIMITS.examGrade}" dir="auto"
                placeholder="${escapeHtml(t("examGradePlaceholder"))}" value="${escapeHtml(s.examGrade)}" />
            </label>
          </div>
          <div class="setup-field">
            <span>${t("savedExams")}</span>
            <ul class="setup-list" data-list="exam"></ul>
            <button class="setup-btn setup-btn-primary" data-action="save-exam"></button>
            <p class="setup-error" data-error="exam" role="alert"></p>
          </div>
        </section>
      </div>
    </div>`;

  const q = <T extends Element = HTMLElement>(sel: string) => panel.querySelector<T>(sel)!;
  const backdrop = q(".setup-backdrop");
  const dailyList = q('[data-list="daily"]');
  const examList = q('[data-list="exam"]');
  const newMinutes = q<HTMLInputElement>('[data-new="minutes"]');
  const saveExamBtn = q<HTMLButtonElement>('[data-action="save-exam"]');

  const showError = (which: "daily" | "exam", key: TextKey | null) => {
    q(`[data-error="${which}"]`).textContent = key ? t(key) : "";
  };

  const renderDaily = () => {
    const minutes = cb.getSettings().dailyPresets;
    dailyList.innerHTML = minutes
      .map((m) => {
        const name = t("minutesShort", { n: m });
        return `<span class="setup-chip">${escapeHtml(name)}<button data-remove-min="${m}" aria-label="${escapeHtml(t("remove", { name }))}">${ICON_CLOSE}</button></span>`;
      })
      .join("");
  };

  const renderExams = () => {
    const { examPresets, examSeconds } = cb.getSettings();
    examList.innerHTML = examPresets.length
      ? examPresets
          .map(
            (p) => `
          <li class="setup-exam">
            <span class="setup-exam-name" dir="auto">${escapeHtml(p.subject || t("examDefaultSubject"))}</span>
            ${p.grade ? `<span class="setup-exam-grade" dir="auto">${escapeHtml(p.grade)}</span>` : ""}
            <span class="setup-exam-time" dir="ltr">${examTimeLabel(p.seconds)}</span>
            <button class="setup-btn" data-use="${escapeHtml(p.id)}">${t("use")}</button>
            <button class="setup-btn setup-btn-quiet" data-delete="${escapeHtml(p.id)}">${t("delete")}</button>
          </li>`,
          )
          .join("")
      : `<li class="setup-empty">${t("noSavedExams")}</li>`;
    saveExamBtn.textContent = `+ ${t("saveCurrentExam", { time: examTimeLabel(examSeconds) })}`;
  };

  const addDaily = () => {
    const existing = cb.getSettings().dailyPresets;
    const result = checkNewPreset(newMinutes.value, existing);
    if ("error" in result) {
      showError("daily", result.error);
      return;
    }
    showError("daily", null);
    cb.update({ dailyPresets: cleanDailyPresets([...existing, result.minutes], existing) });
    newMinutes.value = "";
    renderDaily();
    newMinutes.focus();
  };

  const saveExam = () => {
    const { examPresets, examSubject, examGrade, examSeconds } = cb.getSettings();
    const duplicate = examPresets.some(
      (p) => p.subject === examSubject.trim() && p.grade === examGrade.trim() && p.seconds === examSeconds,
    );
    if (duplicate) return showError("exam", "errorDuplicate");
    if (examPresets.length >= LIMITS.maxPresets) return showError("exam", "errorTooMany");
    showError("exam", null);
    const preset: ExamPreset = {
      id: crypto.randomUUID(),
      subject: examSubject.trim(),
      grade: examGrade.trim(),
      seconds: examSeconds,
    };
    cb.update({ examPresets: [...examPresets, preset] });
    renderExams();
  };

  // Typing in a text field saves it and updates the screen behind right away.
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.dataset.toggle === "sound") cb.update({ sound: input.checked });
    const field = input.dataset.field as "activityLabel" | "examSubject" | "examGrade" | undefined;
    if (field) cb.update({ [field]: input.value });
    if (input === newMinutes) {
      showError("daily", null);
      const clean = normalizeDigits(input.value).slice(0, 2);
      if (clean !== input.value) input.value = clean;
    }
  });

  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Enter" && e.target === newMinutes) {
      e.preventDefault();
      addDaily();
    }
  });

  panel.addEventListener("click", (e) => {
    if (e.target === backdrop) return close(); // click outside the card
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!btn) return;
    const { dataset } = btn;
    if (dataset.action === "close") close();
    else if (dataset.action === "add-daily") addDaily();
    else if (dataset.action === "save-exam") saveExam();
    else if (dataset.action === "test-sound") playChime(cb.getSettings().mode);
    else if (dataset.removeMin) {
      const m = Number(dataset.removeMin);
      cb.update({ dailyPresets: cb.getSettings().dailyPresets.filter((x) => x !== m) });
      showError("daily", null);
      renderDaily();
    } else if (dataset.use) {
      const preset = cb.getSettings().examPresets.find((p) => p.id === dataset.use);
      if (preset) {
        close();
        cb.useExam(preset);
      }
    } else if (dataset.delete) {
      cb.update({ examPresets: cb.getSettings().examPresets.filter((p) => p.id !== dataset.delete) });
      showError("exam", null);
      renderExams();
    }
  });

  let closed = false;
  function close(): void {
    if (closed) return;
    closed = true;
    panel.remove();
    cb.onClose();
  }

  renderDaily();
  renderExams();
  q<HTMLInputElement>('[data-field="activityLabel"]').focus();
  return close;
}
