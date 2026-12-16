import { describe, expect, it, vi } from "vitest";
import { CountdownTimer, displaySeconds, formatClock } from "./timer-engine";

/** A timer driven by a fake clock, so tests don't have to wait in real time. */
function setup(seconds = 60) {
  let clock = 0;
  const timer = new CountdownTimer({ now: () => clock, autoTick: false });
  timer.setDuration(seconds);
  const advance = (ms: number) => {
    clock += ms;
    timer.poll();
  };
  return { timer, advance };
}

describe("CountdownTimer", () => {
  it("is ready with the full time after setting a duration", () => {
    const { timer } = setup(300);
    expect(timer.snapshot).toEqual({ state: "idle", totalMs: 300_000, remainingMs: 300_000 });
  });

  it("counts down from the end time, not tick by tick", () => {
    const { timer, advance } = setup(60);
    timer.start();
    advance(12_345);
    expect(timer.snapshot.state).toBe("running");
    expect(timer.snapshot.remainingMs).toBe(47_655);
  });

  it("keeps the time left while paused, and resumes from there", () => {
    const { timer, advance } = setup(60);
    timer.start();
    advance(10_000);
    timer.pause();
    advance(30_000); // time passing during the pause must not count
    expect(timer.snapshot).toMatchObject({ state: "paused", remainingMs: 50_000 });
    timer.start();
    advance(5_000);
    expect(timer.snapshot.remainingMs).toBe(45_000);
  });

  it("toggle switches between running and paused", () => {
    const { timer } = setup(60);
    timer.toggle();
    expect(timer.snapshot.state).toBe("running");
    timer.toggle();
    expect(timer.snapshot.state).toBe("paused");
  });

  it("finishes at zero and calls the finish listener once", () => {
    const { timer, advance } = setup(10);
    const onFinish = vi.fn();
    timer.onFinish(onFinish);
    timer.start();
    advance(9_999);
    expect(onFinish).not.toHaveBeenCalled();
    advance(1);
    expect(timer.snapshot).toMatchObject({ state: "finished", remainingMs: 0 });
    advance(5_000);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("finishes correctly even if the app was busy and checked very late", () => {
    const { timer, advance } = setup(10);
    timer.start();
    advance(60_000);
    expect(timer.snapshot).toMatchObject({ state: "finished", remainingMs: 0 });
  });

  it("does not start again after finishing until reset", () => {
    const { timer, advance } = setup(5);
    timer.start();
    advance(5_000);
    timer.start();
    expect(timer.snapshot.state).toBe("finished");
    timer.reset();
    expect(timer.snapshot).toMatchObject({ state: "idle", remainingMs: 5_000 });
  });

  it("reset goes back to the last set time, not a default", () => {
    const { timer, advance } = setup(60);
    timer.setDuration(25 * 60);
    timer.start();
    advance(100_000);
    timer.reset();
    expect(timer.snapshot).toEqual({ state: "idle", totalMs: 1_500_000, remainingMs: 1_500_000 });
  });

  it("setting a new duration while running stops the timer", () => {
    const { timer, advance } = setup(60);
    timer.start();
    advance(1_000);
    timer.setDuration(120);
    expect(timer.snapshot).toMatchObject({ state: "idle", remainingMs: 120_000 });
  });

  it("rejects a duration of zero or less", () => {
    const { timer } = setup(60);
    expect(() => timer.setDuration(0)).toThrow(RangeError);
    expect(() => timer.setDuration(-5)).toThrow(RangeError);
    expect(() => timer.setDuration(Number.NaN)).toThrow(RangeError);
  });

  it("tells subscribers about every change", () => {
    const { timer, advance } = setup(60);
    const states: string[] = [];
    timer.subscribe((s) => states.push(s.state));
    timer.start();
    advance(1_000);
    timer.pause();
    timer.reset();
    expect(states).toEqual(["idle", "running", "running", "paused", "idle"]);
  });
});

describe("display helpers", () => {
  it("rounds up so the start shows the full time and 00:00 means finished", () => {
    expect(displaySeconds(300_000)).toBe(300);
    expect(displaySeconds(299_001)).toBe(300);
    expect(displaySeconds(1)).toBe(1);
    expect(displaySeconds(0)).toBe(0);
  });

  it("formats MM:SS and H:MM:SS", () => {
    expect(formatClock(300)).toBe("05:00");
    expect(formatClock(59)).toBe("00:59");
    expect(formatClock(5400)).toBe("1:30:00");
    expect(formatClock(300, true)).toBe("0:05:00");
  });
});
