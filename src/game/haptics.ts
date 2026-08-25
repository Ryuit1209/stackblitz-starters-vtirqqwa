let enabled = true;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

export function haptic(pattern: 'light' | 'success' | 'warning' = 'light') {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  const ms = pattern === 'success' ? [18, 24, 24] : pattern === 'warning' ? [40, 25, 40] : 16;
  navigator.vibrate(ms);
}
