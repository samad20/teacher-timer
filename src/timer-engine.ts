// Countdown logic only (no UI).
//
// The timer never counts seconds one by one. When it starts it remembers the
// moment it should end, and the remaining time is always "end time - now".
// So it stays exact even if Windows is busy or the window is in the background.

export type TimerState = "idle" | "running" | "paused" | "finished";

export interface TimerSnapshot {
  state: TimerState;
  /** The full duration that was set, in milliseconds. */
  totalMs: number;
  /** Time left, in milliseconds (never below 0). */
  remainingMs: number;
}

export type TimerListener = (snapshot: TimerSnapshot) => void;

export interface TimerOptions {
  /** Clock in milliseconds. Defaults to performance.now(), which is not affected by changes to the PC's clock. */
  now?: () => number;
  /** How often listeners are told about the time while running, in ms. */
  tickMs?: number;
  /** Set to false in tests to drive the timer manually with poll(). */
  autoTick?: boolean;
}

export class CountdownTimer {
  private readonly now: () => number;
  private readonly tickMs: number;
  private readonly autoTick: boolean;

  private state: TimerState = "idle";
  private totalMs = 0;
  /** Time left while idle or paused. */
  private storedRemainingMs = 0;
  /** Clock value at which a running timer reaches zero. */
  private endAt = 0;
  private handle: ReturnType<typeof setInterval> | null = null;

  private readonly listeners = new Set<TimerListener>();
  private readonly finishListeners = new Set<() => void>();

  constructor(options: TimerOptions = {}) {
    this.now = options.now ?? (() => performance.now());
    this.tickMs = options.tickMs ?? 100;
    this.autoTick = options.autoTick ?? true;
  }

  /** Sets a new duration in seconds. Stops the timer and makes it ready to start. */
  setDuration(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      throw new RangeError(`Duration must be more than 0 seconds, got ${seconds}`);
    }
    this.stopTicking();
    this.totalMs = Math.round(seconds * 1000);
    this.storedRemainingMs = this.totalMs;
    this.state = "idle";
    this.emit();
  }

  /** Starts, or resumes after a pause. Does nothing if no time is set, it is already running, or it has finished. */
  start(): void {
    if ((this.state !== "idle" && this.state !== "paused") || this.storedRemainingMs <= 0) return;
    this.endAt = this.now() + this.storedRemainingMs;
    this.state = "running";
    this.startTicking();
    this.emit();
  }

  /** Pauses a running timer and keeps the time left. */
  pause(): void {
    if (this.state !== "running") return;
    this.storedRemainingMs = Math.max(0, this.endAt - this.now());
    this.state = "paused";
    this.stopTicking();
    this.emit();
  }

  /** Start/Pause button: pauses when running, otherwise starts. */
  toggle(): void {
    if (this.state === "running") this.pause();
    else this.start();
  }

  /** Stops and goes back to the full duration that was set last. */
  reset(): void {
    this.stopTicking();
    this.storedRemainingMs = this.totalMs;
    this.state = "idle";
    this.emit();
  }

  /** Checks the clock: tells listeners the time left and finishes the timer when it reaches zero. */
  poll(): void {
    if (this.state !== "running") return;
    if (this.endAt - this.now() <= 0) {
      this.stopTicking();
      this.storedRemainingMs = 0;
      this.state = "finished";
      this.emit();
      this.finishListeners.forEach((fn) => fn());
      return;
    }
    this.emit();
  }

  get snapshot(): TimerSnapshot {
    const remainingMs =
      this.state === "running" ? Math.max(0, this.endAt - this.now()) : this.storedRemainingMs;
    return { state: this.state, totalMs: this.totalMs, remainingMs };
  }

  /** Called on every tick and every change of state. Returns a function that stops listening. */
  subscribe(listener: TimerListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  /** Called once each time the countdown reaches zero. Returns a function that stops listening. */
  onFinish(listener: () => void): () => void {
    this.finishListeners.add(listener);
    return () => this.finishListeners.delete(listener);
  }

  dispose(): void {
    this.stopTicking();
    this.listeners.clear();
    this.finishListeners.clear();
  }

  private emit(): void {
    const snap = this.snapshot;
    this.listeners.forEach((fn) => fn(snap));
  }

  private startTicking(): void {
    if (!this.autoTick || this.handle !== null) return;
    this.handle = setInterval(() => this.poll(), this.tickMs);
  }

  private stopTicking(): void {
    if (this.handle !== null) {
      clearInterval(this.handle);
      this.handle = null;
    }
  }
}

/**
 * Whole seconds to show on screen. Rounds up, so a 5-minute timer shows 05:00
 * when it starts and 00:00 only when it has really finished.
 */
export function displaySeconds(remainingMs: number): number {
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

/** Formats seconds as MM:SS, or H:MM:SS when there are hours (or when withHours is true). */
export function formatClock(totalSeconds: number, withHours = false): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p2 = (n: number) => String(n).padStart(2, "0");
  return h > 0 || withHours ? `${h}:${p2(m)}:${p2(sec)}` : `${p2(m)}:${p2(sec)}`;
}
