import type { SkillInventory } from '@/types/game';

export const INITIAL_SKILL_INVENTORY: SkillInventory = {
  undo: 3,
  hint: 3,
  swap: 1,
};

export const COMBO_WINDOW_MS = 4_500;
export const PROMOTION_TOP = 10;
export const LEAGUE_SIZE = 50;
export const BOT_COUNT = LEAGUE_SIZE - 1;
export const SEASON_DURATION_MS = 24 * 60 * 60 * 1000;
export const SKILL_REWARD_INTERVAL = 3;
