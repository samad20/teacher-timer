// End-of-time sound, made with the Web Audio API (no sound files, works offline).
// Daily mode: a short, happy three-note chime. Exam mode: three calm bell strikes.
export type ChimeKind = "daily" | "exam";

let ctx: AudioContext | null = null;

function audio(): AudioContext {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft bell-like note: a sine with a quiet overtone that fades out. */
function note(ac: AudioContext, freq: number, at: number, length: number, volume: number): void {
  for (const [ratio, gainShare] of [
    [1, 1],
    [2.76, 0.18],
  ] as const) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume * gainShare, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(ac.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}

export function playChime(kind: ChimeKind): void {
  try {
    const ac = audio();
    const t0 = ac.currentTime + 0.05;
    if (kind === "daily") {
      [523.25, 659.25, 783.99].forEach((f, i) => note(ac, f, t0 + i * 0.18, 0.9, 0.35)); // C E G
    } else {
      [0, 1.3, 2.6].forEach((delay) => note(ac, 440, t0 + delay, 2.2, 0.4)); // three bell strikes
    }
  } catch (error) {
    console.error("Could not play sound", error); // never stop the timer because of sound
  }
}

/**
 * Browsers only allow sound after the user has clicked something. Call this from a click
 * (e.g. Start) so the end chime can play later even if nobody touches the app meanwhile.
 */
export function unlockAudio(): void {
  try {
    audio();
  } catch {
    /* no audio device: stay silent */
  }
}
