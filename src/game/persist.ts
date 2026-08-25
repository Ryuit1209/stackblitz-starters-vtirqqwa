import { MAX_LEVEL_ID } from '@/data/levels';
import { INITIAL_SKILL_INVENTORY } from '@/game/balance';
import { ensureLeague, type LeagueState } from '@/game/league';
import type { SkillInventory } from '@/types/game';

const STORAGE_KEY = 'tidy-drawer:save-v6';
export const SAVE_VERSION = 6;

export interface PersistSettings {
  sound: boolean;
  haptics: boolean;
}

export interface PersistState {
  version: number;
  tutorialCompleted: boolean;
  miniTutorials: Record<string, boolean>;
  lastPlayedLevel: number;
  highestUnlockedLevel: number;
  clearedLevels: number[];
  bestStars: Record<number, number>;
  settings: PersistSettings;
  league: LeagueState | null;
  skillInventory: SkillInventory;
  skillRewardedLevels: number[];
  playerNickname: string;
  nicknameChosen: boolean;
}

export const DEFAULT_STATE: PersistState = {
  version: SAVE_VERSION,
  tutorialCompleted: false,
  miniTutorials: {},
  lastPlayedLevel: 1,
  highestUnlockedLevel: 1,
  clearedLevels: [],
  bestStars: {},
  settings: { sound: true, haptics: true },
  league: null,
  skillInventory: { ...INITIAL_SKILL_INVENTORY },
  skillRewardedLevels: [],
  playerNickname: '정리새싹',
  nicknameChosen: false,
};

function validSkillInventory(value: unknown): SkillInventory {
  const raw = value && typeof value === 'object' ? value as Partial<SkillInventory> : {};
  return {
    undo: Math.max(0, Math.floor(typeof raw.undo === 'number' ? raw.undo : INITIAL_SKILL_INVENTORY.undo)),
    hint: Math.max(0, Math.floor(typeof raw.hint === 'number' ? raw.hint : INITIAL_SKILL_INVENTORY.hint)),
    swap: Math.max(0, Math.floor(typeof raw.swap === 'number' ? raw.swap : INITIAL_SKILL_INVENTORY.swap)),
  };
}

function isLeagueState(value: unknown): value is LeagueState {
  if (!value || typeof value !== 'object') return false;
  const league = value as Partial<LeagueState>;
  return typeof league.tierId === 'string'
    && typeof league.seasonId === 'string'
    && typeof league.seasonStartTime === 'number'
    && typeof league.seasonEndTime === 'number'
    && typeof league.userScore === 'number'
    && Array.isArray(league.bots)
    && league.bots.length === 49
    && league.bots.every((bot) => !!bot && typeof bot.skill === 'number' && typeof bot.activity === 'number' && typeof bot.consistency === 'number')
    && !!league.seasonLevelStars
    && typeof league.seasonLevelStars === 'object';
}


function rebalanceLegacyLeague(league: LeagueState | null, force = false): LeagueState | null {
  if (!league || league.bots.length === 0) return league;
  const averageTarget = league.bots.reduce((sum, bot) => sum + (bot.targetScore ?? 0), 0) / league.bots.length;
  if (!force && averageTarget >= 60) return league;

  // v6 made the race intentionally slower. Keep the existing season/tier/user score,
  // but expand old bot targets so an upgraded save does not retain the former fast ladder.
  return {
    ...league,
    bots: league.bots.map((bot) => ({
      ...bot,
      targetScore: Math.max(42, Math.round(32 + bot.targetScore * 1.65 + bot.skill * 18 + bot.activity * 8)),
    })),
  };
}

function clampLevel(value: unknown, fallback = 1) {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.max(1, Math.min(MAX_LEVEL_ID, n));
}

function cleanNickname(value: unknown) {
  if (typeof value !== 'string') return '정리새싹';
  const text = value.trim().slice(0, 12);
  return text || '정리새싹';
}

export function loadPersistState(): PersistState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
      ?? window.localStorage.getItem('tidy-drawer:save-v5')
      ?? window.localStorage.getItem('tidy-drawer:save-v4')
      ?? window.localStorage.getItem('tidy-drawer:save-v3')
      ?? window.localStorage.getItem('tidy-drawer:save-v1');
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistState> & { skillInventory?: Partial<SkillInventory> & { shuffle?: number } };
    const clearedLevels = Array.isArray(parsed.clearedLevels)
      ? parsed.clearedLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= MAX_LEVEL_ID)
      : [];
    const inferredHighest = clearedLevels.length ? Math.min(MAX_LEVEL_ID, Math.max(...clearedLevels) + 1) : 1;

    const legacySkills = parsed.skillInventory && typeof parsed.skillInventory === 'object'
      ? {
          ...parsed.skillInventory,
          swap: typeof parsed.skillInventory.swap === 'number'
            ? parsed.skillInventory.swap
            : typeof parsed.skillInventory.shuffle === 'number'
              ? parsed.skillInventory.shuffle
              : INITIAL_SKILL_INVENTORY.swap,
        }
      : INITIAL_SKILL_INVENTORY;

    return {
      version: SAVE_VERSION,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      miniTutorials: parsed.miniTutorials && typeof parsed.miniTutorials === 'object' ? parsed.miniTutorials : {},
      lastPlayedLevel: clampLevel(parsed.lastPlayedLevel),
      highestUnlockedLevel: Math.max(inferredHighest, clampLevel(parsed.highestUnlockedLevel)),
      clearedLevels: [...new Set(clearedLevels)].sort((a, b) => a - b),
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      settings: {
        sound: parsed.settings?.sound ?? true,
        haptics: parsed.settings?.haptics ?? true,
      },
      league: rebalanceLegacyLeague(isLeagueState(parsed.league) ? parsed.league : null, (parsed.version ?? 0) < SAVE_VERSION),
      skillInventory: validSkillInventory(legacySkills),
      skillRewardedLevels: Array.isArray(parsed.skillRewardedLevels)
        ? parsed.skillRewardedLevels.filter((n): n is number => typeof n === 'number' && n > 0 && n <= MAX_LEVEL_ID)
        : [],
      playerNickname: cleanNickname(parsed.playerNickname),
      nicknameChosen: Boolean(parsed.nicknameChosen)
        || (typeof parsed.playerNickname === 'string'
          && parsed.playerNickname.trim().length > 0
          && cleanNickname(parsed.playerNickname) !== '정리새싹'),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function savePersistState(state: PersistState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: SAVE_VERSION }));
  } catch {
    // Storage can be unavailable in private/sandboxed environments; gameplay should continue.
  }
}

export function resetPersistState() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem('tidy-drawer:save-v5');
    window.localStorage.removeItem('tidy-drawer:save-v4');
    window.localStorage.removeItem('tidy-drawer:save-v3');
    window.localStorage.removeItem('tidy-drawer:save-v1');
  } catch {
    // ignore
  }
}

export function estimatePlayerSkill(bestStars: Record<number, number>) {
  const entries = Object.entries(bestStars)
    .map(([id, stars]) => ({ id: Number(id), stars }))
    .filter((entry) => Number.isFinite(entry.id) && entry.stars > 0)
    .sort((a, b) => a.id - b.id)
    .slice(-30);

  if (entries.length === 0) return 0.45;
  const weighted = entries.reduce((sum, entry, index) => sum + entry.stars * (1 + index / Math.max(1, entries.length - 1) * 0.6), 0);
  const weights = entries.reduce((sum, _entry, index) => sum + (1 + index / Math.max(1, entries.length - 1) * 0.6), 0);
  const starAverage = weighted / weights / 3;
  const threeStarRate = entries.filter((entry) => entry.stars === 3).length / entries.length;
  const confidence = Math.min(1, entries.length / 15);
  const observed = starAverage * 0.78 + threeStarRate * 0.22;
  return Math.max(0.2, Math.min(0.96, 0.45 * (1 - confidence) + observed * confidence));
}

export function normalizeLeague(league: LeagueState | null, bestStars: Record<number, number>, now = Date.now()) {
  return ensureLeague(league, now, estimatePlayerSkill(bestStars));
}
