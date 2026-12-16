// Daily (classroom) screen: sand clock, presets, confetti.
import { autoHideWhileRunning, createControls } from "../components/controls";
import { escapeHtml } from "../html";
import { t } from "../i18n";
import { displaySeconds, formatClock, type CountdownTimer } from "../timer-engine";

export interface DailyOptions {
  /** Text in the label at the top, e.g. "Group work". */
  label: string;
  /** Quick time buttons, in minutes. */
  presetMinutes: number[];
}

const FUN_COLORS = ["var(--accent)", "var(--amber)", "var(--pink)", "var(--blue)", "var(--coral)", "var(--teal)"];

/** Sand height (in SVG units) of a full half of the glass. */
const SAND = 85;
const GLASS_PATH = "M30,20 L130,20 Q130,82 84,110 Q130,138 130,200 L30,200 Q30,138 76,110 Q30,82 30,20 Z";

/** Floating background shapes: [left %, top %, shape, size px]. */
const SHAPES: [number, number, "circle" | "square" | "triangle", number][] = [
  [7, 12, "square", 22],
  [88, 9, "circle", 26],
  [4, 55, "circle", 18],
  [93, 48, "square", 20],
  [48, 5, "triangle", 22],
  [20, 78, "triangle", 18],
  [80, 74, "circle", 14],
];

const TROPHY = `<svg class="trophy" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="var(--amber)"/>
  <path d="M18 12H9a9 9 0 0 0 11 13M46 12h9a9 9 0 0 1-11 13" fill="none" stroke="var(--amber)" stroke-width="4" stroke-linecap="round"/>
  <rect x="28" y="35" width="8" height="10" fill="var(--amber)"/>
  <rect x="19" y="45" width="26" height="8" rx="3" fill="var(--accent-strong)"/>
</svg>`;

/** Builds the daily screen. Returns a function that stops it listening to the timer. */
export function createDailyScreen(root: HTMLElement, timer: CountdownTimer, options: DailyOptions): () => void {
  root.innerHTML = `
    <section class="daily" data-state="idle">
      <div class="daily-decor" aria-hidden="true">
        ${SHAPES.map(
          ([x, y, shape, size], i) =>
            `<span class="shape shape-${shape}" style="left:${x}%;top:${y}%;--size:${size}px;--color:${FUN_COLORS[i % FUN_COLORS.length]};--delay:${(i * 0.45).toFixed(2)}s;--dur:${3 + (i % 3)}s"></span>`,
        ).join("")}
      </div>

      <header class="daily-top"><span class="daily-label" dir="auto">${escapeHtml(options.label)}</span></header>

      <div class="daily-stage">
        <div class="daily-clock" dir="ltr">
          <svg class="hourglass" viewBox="0 0 160 220" aria-hidden="true">
            <defs><clipPath id="hourglass-clip"><path d="${GLASS_PATH}"/></clipPath></defs>
            <path d="${GLASS_PATH}" class="glass"/>
            <g clip-path="url(#hourglass-clip)">
              <rect class="sand sand-top" x="20" width="120"/>
              <rect class="sand sand-bottom" x="20" width="120"/>
              <line class="sand-stream" x1="80" y1="108" x2="80" y2="200"/>
            </g>
            <rect class="frame" x="18" y="8" width="124" height="14" rx="7"/>
            <rect class="frame" x="18" y="198" width="124" height="14" rx="7"/>
          </svg>
          <div class="daily-digits" role="timer" aria-live="off"></div>
        </div>
        <div class="daily-done">${TROPHY}<div class="done-text">${t("wellDone")}</div></div>
      </div>

      <footer class="daily-controls"></footer>
      <div class="confetti" aria-hidden="true"></div>
    </section>`;

  const screen = root.querySelector<HTMLElement>(".daily")!;
  const digits = screen.querySelector<HTMLElement>(".daily-digits")!;
  const sandTop = screen.querySelector<SVGRectElement>(".sand-top")!;
  const sandBottom = screen.querySelector<SVGRectElement>(".sand-bottom")!;
  const stream = screen.querySelector<SVGLineElement>(".sand-stream")!;
  const confetti = screen.querySelector<HTMLElement>(".confetti")!;

  const stopControls = createControls(screen.querySelector(".daily-controls")!, timer, {
    presets: options.presetMinutes.map((m, i) => ({
      label: t("minutesShort", { n: m }),
      seconds: m * 60,
      color: FUN_COLORS[i % FUN_COLORS.length],
    })),
    entryFormat: "mm:ss",
  });
  const stopAutoHide = autoHideWhileRunning(screen, timer);

  const stopListening = timer.subscribe(({ state, totalMs, remainingMs }) => {
    const fraction = totalMs > 0 ? remainingMs / totalMs : 1;
    const seconds = displaySeconds(remainingMs);

    digits.textContent = formatClock(seconds);

    // Sand moves from the top half to the bottom half.
    const top = SAND * fraction;
    const bottom = SAND - top;
    sandTop.setAttribute("y", String(110 - top));
    sandTop.setAttribute("height", String(top));
    sandBottom.setAttribute("y", String(200 - bottom));
    sandBottom.setAttribute("height", String(bottom));
    stream.setAttribute("y2", String(200 - bottom));

    // Sand and label color: purple, then amber, then coral as time runs low.
    screen.style.setProperty("--sand", fraction > 0.5 ? "var(--accent)" : fraction > 0.2 ? "var(--amber)" : "var(--coral)");

    screen.dataset.state = state;
    screen.classList.toggle("is-low", state === "running" && seconds <= 10);

    if (state === "finished") throwConfetti(confetti);
    else confetti.replaceChildren();
  });

  return () => {
    stopListening();
    stopControls();
    stopAutoHide();
  };
}

function throwConfetti(layer: HTMLElement): void {
  if (layer.childElementCount > 0) return;
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("span");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty("--color", FUN_COLORS[i % FUN_COLORS.length]);
    piece.style.setProperty("--h", `${8 + (i % 3) * 5}px`);
    piece.style.setProperty("--fall", `${2.2 + Math.random() * 2}s`);
    piece.style.setProperty("--delay", `${Math.random() * 1.8}s`);
    piece.style.setProperty("--spin", `${360 + Math.round(Math.random() * 540)}deg`);
    layer.appendChild(piece);
  }
}
