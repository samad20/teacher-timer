// Keeps the screen (projector) from sleeping or dimming while a timer runs.
// Uses the Screen Wake Lock API, which the Windows WebView2 supports.
let lock: WakeLockSentinel | null = null;
let wanted = false;
let asking = false;

async function request(): Promise<void> {
  if (!wanted || lock || asking || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
  asking = true;
  try {
    const sentinel = await navigator.wakeLock.request("screen");
    sentinel.addEventListener("release", () => {
      if (lock === sentinel) lock = null;
    });
    if (wanted) lock = sentinel;
    else void sentinel.release(); // the timer stopped while we were asking
  } catch (error) {
    // Refused (e.g. battery saver). Ask again only on the next start or when the window is shown again.
    console.warn("Could not keep the screen awake", error);
  } finally {
    asking = false;
  }
}

/** Turns the wake lock on (timer running) or off (paused, stopped, finished). Cheap to call on every tick. */
export function keepScreenAwake(on: boolean): void {
  if (on === wanted) return;
  wanted = on;
  if (on) void request();
  else if (lock) {
    void lock.release();
    lock = null;
  }
}

// Windows drops the lock when the window is minimized; take it back when it is shown again.
document.addEventListener("visibilitychange", () => void request());
