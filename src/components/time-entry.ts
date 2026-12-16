// Time entry boxes: MM:SS (daily) or H:MM:SS (exam).
// Typing a time updates the timer right away; there is no Set button.
import { t, type TextKey } from "../i18n";
import type { CountdownTimer } from "../timer-engine";

export type EntryFormat = "mm:ss" | "h:mm:ss";
type Unit = "h" | "m" | "s";

const MAX_LENGTH: Record<Unit, number> = { h: 1, m: 2, s: 2 };
const UNIT_LABEL: Record<Unit, TextKey> = { h: "unitHours", m: "unitMinutes", s: "unitSeconds" };

export type EntryResult = { seconds: number } | { error: TextKey };

/** Keeps only digits. Arabic-Indic digits (٠–٩ and ۰–۹ from an Arabic keyboard) become 0–9. */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "");
}

/** Checks what was typed and turns it into seconds. Empty boxes count as 0. */
export function parseEntry(values: Partial<Record<Unit, string>>, format: EntryFormat): EntryResult {
  const num = (u: Unit) => Number(normalizeDigits(values[u] ?? "") || "0");
  const h = format === "h:mm:ss" ? num("h") : 0;
  const m = num("m");
  const s = num("s");
  if (s > 59) return { error: "errorSeconds" };
  if (format === "h:mm:ss" && m > 59) return { error: "errorMinutes" };
  const seconds = h * 3600 + m * 60 + s;
  if (seconds <= 0) return { error: "errorZero" };
  return { seconds };
}

/** Splits a duration into the values the boxes show. */
export function splitForEntry(totalSeconds: number, format: EntryFormat): Record<Unit, string> {
  const total = Math.max(0, Math.round(totalSeconds));
  const p2 = (n: number) => String(n).padStart(2, "0");
  if (format === "h:mm:ss") {
    return { h: String(Math.floor(total / 3600)), m: p2(Math.floor((total % 3600) / 60)), s: p2(total % 60) };
  }
  return { h: "0", m: p2(Math.min(99, Math.floor(total / 60))), s: p2(total % 60) };
}

/**
 * Builds the boxes inside `container`. `errorEl` shows problems such as "Seconds go up to 59".
 * Enter starts the timer; the boxes are locked while it runs.
 * Returns a function that stops it listening to the timer.
 */
export function createTimeEntry(
  container: HTMLElement,
  errorEl: HTMLElement,
  timer: CountdownTimer,
  format: EntryFormat,
): () => void {
  const units: Unit[] = format === "h:mm:ss" ? ["h", "m", "s"] : ["m", "s"];
  container.classList.add("time-entry");
  container.dir = "ltr";
  container.innerHTML = units
    .map(
      (u, i) =>
        `${i > 0 ? '<span class="te-colon" aria-hidden="true">:</span>' : ""}
        <label class="te-field">
          <input data-unit="${u}" inputmode="numeric" autocomplete="off" maxlength="${MAX_LENGTH[u]}" aria-label="${t(UNIT_LABEL[u])}" />
          <span>${t(UNIT_LABEL[u])}</span>
        </label>`,
    )
    .join("");

  const inputs = units.map((u) => container.querySelector<HTMLInputElement>(`input[data-unit="${u}"]`)!);
  let hasError = false;

  const showError = (key: TextKey | null) => {
    hasError = key !== null;
    errorEl.textContent = key ? t(key) : "";
    container.classList.toggle("has-error", hasError);
  };

  /** Puts the timer's set time into the boxes. Skips the box being typed in, unless `force`. */
  const fill = (totalMs: number, force = false) => {
    const values = splitForEntry(totalMs / 1000, format);
    inputs.forEach((input) => {
      if (force || document.activeElement !== input) input.value = values[input.dataset.unit as Unit];
    });
  };

  const readValues = () =>
    Object.fromEntries(inputs.map((i) => [i.dataset.unit, i.value])) as Partial<Record<Unit, string>>;

  container.addEventListener("focusin", (e) => (e.target as HTMLInputElement).select?.());

  container.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    const clean = normalizeDigits(input.value).slice(0, input.maxLength);
    if (clean !== input.value) input.value = clean;

    const result = parseEntry(readValues(), format);
    if ("error" in result) {
      showError(result.error);
    } else {
      showError(null);
      timer.setDuration(result.seconds);
    }

    // Box full: jump to the next one.
    const index = inputs.indexOf(input);
    if (clean.length >= input.maxLength && index < inputs.length - 1) inputs[index + 1].focus();
  });

  container.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      (e.target as HTMLElement).blur();
      if (!hasError) timer.start();
    } else if (e.key === "Escape") {
      (e.target as HTMLElement).blur();
    }
  });

  // Leaving the boxes: undo anything invalid and tidy up (5 → 05).
  container.addEventListener("focusout", (e) => {
    if (container.contains(e.relatedTarget as Node)) return;
    showError(null);
    fill(timer.snapshot.totalMs, true);
  });

  return timer.subscribe(({ state, totalMs }) => {
    inputs.forEach((input) => (input.disabled = state === "running"));
    fill(totalMs);
  });
}
