import type { LevelDef } from '@/types/game';

export function starsForElapsed(level: Pick<LevelDef, 'threeStarMs' | 'twoStarMs'>, elapsedMs: number): number {
  const threeStarMs = Math.max(1, level.threeStarMs ?? 60_000);
  const twoStarMs = Math.max(threeStarMs + 1, level.twoStarMs ?? Math.round(threeStarMs * 1.55));
  if (elapsedMs <= threeStarMs) return 3;
  if (elapsedMs <= twoStarMs) return 2;
  return 1;
}

export function nextStarDropMs(level: Pick<LevelDef, 'threeStarMs' | 'twoStarMs'>, elapsedMs: number): number | null {
  const stars = starsForElapsed(level, elapsedMs);
  if (stars === 3) return Math.max(0, (level.threeStarMs ?? 60_000) - elapsedMs);
  if (stars === 2) return Math.max(0, (level.twoStarMs ?? 90_000) - elapsedMs);
  return null;
}

export function formatStageTime(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
