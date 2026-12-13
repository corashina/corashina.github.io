// Synth sound effects made with Web Audio, so the slop edition ships no audio files.
// Browsers only allow sound after the first click, so nothing plays before that.

let context: AudioContext | null = null;
let muted = false;

export const isMuted = (): boolean => muted;
export const setMuted = (value: boolean): void => {
  muted = value;
};

/** Call from a click handler: creates or wakes the audio context. */
export function unlockAudio(): void {
  if (typeof window === "undefined" || !("AudioContext" in window)) return;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
}

function tone(frequency: number, start: number, duration: number, type: OscillatorType, volume = 0.08): void {
  if (!context || muted || context.state !== "running") return;
  const at = context.currentTime + start;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

/** A rising "ding ding" for toasts. */
export const playDing = (): void => {
  tone(880, 0, 0.15, "sine");
  tone(1320, 0.1, 0.25, "sine");
};

/** The wooden "tung" of a click. */
export const playTung = (): void => {
  tone(180, 0, 0.12, "triangle", 0.2);
  tone(90, 0, 0.18, "sine", 0.15);
};

/** A cheap air horn for big moments. */
export const playHorn = (): void => {
  for (let i = 0; i < 3; i += 1) {
    tone(466, i * 0.18, 0.16, "sawtooth", 0.06);
    tone(470, i * 0.18, 0.16, "square", 0.03);
  }
  tone(466, 0.6, 0.6, "sawtooth", 0.06);
};

/** A short blip per letter while the bot "types". */
export const playBlip = (): void => tone(600 + Math.random() * 600, 0, 0.04, "square", 0.02);
