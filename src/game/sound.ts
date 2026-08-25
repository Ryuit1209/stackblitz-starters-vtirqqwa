let enabled = true;
let ctx: AudioContext | null = null;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function context(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, duration = 0.08, volume = 0.035, type: OscillatorType = 'sine') {
  const audio = context();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = freq;
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

export const playPick = () => tone(440, 0.07, 0.025, 'triangle');
export const playDrop = () => tone(330, 0.06, 0.02, 'sine');
export function playMatch() {
  tone(660, 0.09, 0.03, 'triangle');
  window.setTimeout(() => tone(880, 0.11, 0.03, 'triangle'), 70);
}
export const playBlocked = () => tone(150, 0.08, 0.018, 'square');
export const playSkill = () => tone(520, 0.08, 0.025, 'sine');
export function playClear() {
  tone(660, 0.1, 0.035, 'triangle');
  window.setTimeout(() => tone(880, 0.12, 0.035, 'triangle'), 90);
  window.setTimeout(() => tone(1100, 0.16, 0.03, 'triangle'), 180);
}
export const playGameOver = () => tone(130, 0.2, 0.02, 'sawtooth');
