import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_LEVEL_ID } from '@/data/levels';
import { addLeagueStars, clearPendingResult, ensureLeague, type LeagueState } from '@/game/league';
import {
  DEFAULT_STATE,
  estimatePlayerSkill,
  loadPersistState,
  resetPersistState,
  savePersistState,
  type PersistSettings,
  type PersistState,
} from '@/game/persist';
import { setSoundEnabled } from '@/game/sound';
import { setHapticsEnabled } from '@/game/haptics';
import type { SkillKey } from '@/types/game';

export function usePersist() {
  const [state, setState] = useState<PersistState>(() => loadPersistState());
  const firstRef = useRef(true);

  useEffect(() => {
    setSoundEnabled(state.settings.sound);
    setHapticsEnabled(state.settings.haptics);
  }, [state.settings.sound, state.settings.haptics]);

  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    savePersistState(state);
  }, [state]);

  const update = useCallback((patch: Partial<PersistState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateSettings = useCallback((patch: Partial<PersistSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const setPlayerNickname = useCallback((nickname: string) => {
    const clean = nickname.trim().slice(0, 12) || '정리새싹';
    setState((prev) => ({ ...prev, playerNickname: clean }));
  }, []);

  const completeNicknameSetup = useCallback((nickname: string) => {
    const clean = nickname.trim().slice(0, 12);
    if (!clean) return false;
    setState((prev) => ({ ...prev, playerNickname: clean, nicknameChosen: true }));
    return true;
  }, []);

  const setLastPlayed = useCallback((levelId: number) => {
    const id = Math.max(1, Math.min(MAX_LEVEL_ID, levelId));
    setState((prev) => ({ ...prev, lastPlayedLevel: id }));
  }, []);

  const markLevelCleared = useCallback((levelId: number, stars: number) => {
    setState((prev) => {
      const clearedLevels = prev.clearedLevels.includes(levelId)
        ? prev.clearedLevels
        : [...prev.clearedLevels, levelId].sort((a, b) => a - b);
      return {
        ...prev,
        clearedLevels,
        bestStars: { ...prev.bestStars, [levelId]: Math.max(prev.bestStars[levelId] ?? 0, stars) },
        highestUnlockedLevel: Math.min(MAX_LEVEL_ID, Math.max(prev.highestUnlockedLevel, levelId + 1)),
        lastPlayedLevel: Math.min(MAX_LEVEL_ID, levelId < MAX_LEVEL_ID ? levelId + 1 : levelId),
      };
    });
  }, []);

  const spendSkill = useCallback((skill: SkillKey) => {
    setState((prev) => {
      if (prev.skillInventory[skill] <= 0) return prev;
      return {
        ...prev,
        skillInventory: {
          ...prev.skillInventory,
          [skill]: prev.skillInventory[skill] - 1,
        },
      };
    });
  }, []);

  const claimSkillReward = useCallback((levelId: number, skill: SkillKey) => {
    setState((prev) => {
      if (prev.skillRewardedLevels.includes(levelId)) return prev;
      return {
        ...prev,
        skillRewardedLevels: [...prev.skillRewardedLevels, levelId].sort((a, b) => a - b),
        skillInventory: {
          ...prev.skillInventory,
          [skill]: prev.skillInventory[skill] + 1,
        },
      };
    });
  }, []);

  const markMiniTutorialSeen = useCallback((key: string) => {
    setState((prev) => ({ ...prev, miniTutorials: { ...prev.miniTutorials, [key]: true } }));
  }, []);

  const resetTutorial = useCallback(() => {
    setState((prev) => ({ ...prev, tutorialCompleted: false }));
  }, []);

  const ensureLeagueState = useCallback((now = Date.now()) => {
    setState((prev) => ({
      ...prev,
      league: ensureLeague(prev.league, now, estimatePlayerSkill(prev.bestStars)),
    }));
  }, []);

  const addStarsToLeague = useCallback((levelId: number, stars: number, now = Date.now()) => {
    const ensured = ensureLeague(state.league, now, estimatePlayerSkill(state.bestStars));
    const next = addLeagueStars(ensured, levelId, stars, now);
    setState((prev) => ({ ...prev, league: next.league }));
    return next;
  }, [state.league, state.bestStars]);

  const setLeague = useCallback((league: LeagueState) => {
    setState((prev) => ({ ...prev, league }));
  }, []);

  const dismissSeasonResult = useCallback(() => {
    setState((prev) => prev.league ? { ...prev, league: clearPendingResult(prev.league) } : prev);
  }, []);

  const resetAll = useCallback(() => {
    resetPersistState();
    setState(DEFAULT_STATE);
  }, []);

  return {
    state,
    update,
    updateSettings,
    setPlayerNickname,
    completeNicknameSetup,
    setLastPlayed,
    markLevelCleared,
    spendSkill,
    claimSkillReward,
    markMiniTutorialSeen,
    resetTutorial,
    ensureLeagueState,
    addStarsToLeague,
    setLeague,
    dismissSeasonResult,
    resetAll,
  };
}
