import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { DrawerPowerId, DrawerRuntimeItem, LevelDef, SkillInventory, SkillKey, TrayItem } from '@/types/game';
import { COMBO_WINDOW_MS } from '@/game/balance';
import {
  activeTrayCount,
  addToTray,
  chooseHint,
  getBlockingItems,
  getSelectableIds,
  removeMatched,
  swapSelectable,
  toRuntimeItems,
} from '@/game/gameLogic';
import { nextStarDropMs, starsForElapsed } from '@/game/starRating';
import { haptic } from '@/game/haptics';
import { playBlocked, playClear, playGameOver, playMatch, playPick, playSkill } from '@/game/sound';

export type GamePhase = 'playing' | 'won' | 'lost';

export interface GameState {
  drawer: DrawerRuntimeItem[];
  tray: TrayItem[];
  phase: GamePhase;
  skills: SkillInventory;
  activeDrawerIndex: number;
  matchedUids: string[];
  hintItemId: string | null;
  shakeItemId: string | null;
  blockerHighlightId: string | null;
  comboCount: number;
  maxCombo: number;
  lastMatchAt: number;
  dangerSeen: boolean;
  dangerRecovered: boolean;
  undoUsed: number;
  hintUsed: number;
  swapUsed: number;
  elapsedMsAtEnd: number | null;
  bonusTraySlots: number;
  usedPowerUpIds: string[];
}

interface Snapshot {
  drawer: DrawerRuntimeItem[];
  tray: TrayItem[];
  activeDrawerIndex: number;
  comboCount: number;
  maxCombo: number;
  lastMatchAt: number;
  dangerSeen: boolean;
  dangerRecovered: boolean;
}

type Action =
  | { type: 'PICK'; item: DrawerRuntimeItem; now: number; capacity: number }
  | { type: 'CLEAR_MATCH'; capacity: number; elapsedMs: number }
  | { type: 'BLOCK'; itemId: string; blockerId: string | null }
  | { type: 'CLEAR_FEEDBACK' }
  | { type: 'UNDO'; snapshot: Snapshot }
  | { type: 'SWAP'; drawer: DrawerRuntimeItem[] }
  | { type: 'HINT'; itemId: string | null }
  | { type: 'POWER_UP'; itemId: string; power: DrawerPowerId }
  | { type: 'SWITCH_DRAWER'; index: number }
  | { type: 'RESET'; level: LevelDef; skills: SkillInventory };

function itemDrawerIndex(item: DrawerRuntimeItem) {
  return item.drawerIndex ?? 0;
}

function makeInitial(level: LevelDef, skills: SkillInventory): GameState {
  return {
    drawer: toRuntimeItems(level),
    tray: [],
    phase: 'playing',
    skills: { ...skills },
    activeDrawerIndex: 0,
    matchedUids: [],
    hintItemId: null,
    shakeItemId: null,
    blockerHighlightId: null,
    comboCount: 0,
    maxCombo: 0,
    lastMatchAt: 0,
    dangerSeen: false,
    dangerRecovered: false,
    undoUsed: 0,
    hintUsed: 0,
    swapUsed: 0,
    elapsedMsAtEnd: null,
    bonusTraySlots: 0,
    usedPowerUpIds: [],
  };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'PICK': {
      if (state.phase !== 'playing' || state.matchedUids.length > 0) return state;
      if (!state.drawer.some((item) => item.id === action.item.id)) return state;
      if (itemDrawerIndex(action.item) !== state.activeDrawerIndex) return state;

      const added = addToTray(state.tray, action.item);
      const drawer = state.drawer.filter((item) => item.id !== action.item.id);
      const dangerSeen = state.dangerSeen || activeTrayCount(added.tray) >= action.capacity - 1;

      if (added.matchedUids.length > 0) {
        const comboCount = state.lastMatchAt > 0 && action.now - state.lastMatchAt <= COMBO_WINDOW_MS
          ? state.comboCount + 1
          : 1;
        return {
          ...state,
          drawer,
          tray: added.tray,
          matchedUids: added.matchedUids,
          hintItemId: null,
          shakeItemId: null,
          blockerHighlightId: null,
          comboCount,
          maxCombo: Math.max(state.maxCombo, comboCount),
          lastMatchAt: action.now,
          dangerSeen,
        };
      }

      const trayCount = activeTrayCount(added.tray);
      let phase: GamePhase = state.phase;
      if (trayCount >= action.capacity) phase = 'lost';
      else if (drawer.length === 0) phase = trayCount === 0 ? 'won' : 'lost';

      return {
        ...state,
        drawer,
        tray: added.tray,
        phase,
        hintItemId: null,
        shakeItemId: null,
        blockerHighlightId: null,
        dangerSeen,
      };
    }

    case 'CLEAR_MATCH': {
      if (state.matchedUids.length === 0) return state;
      const tray = removeMatched(state.tray, state.matchedUids);
      const count = activeTrayCount(tray);
      const dangerRecovered = state.dangerRecovered || (state.dangerSeen && count <= Math.max(0, action.capacity - 3));
      const phase: GamePhase = state.drawer.length === 0
        ? 'won'
        : count >= action.capacity
          ? 'lost'
          : 'playing';
      return {
        ...state,
        tray,
        matchedUids: [],
        phase,
        dangerRecovered,
        elapsedMsAtEnd: phase === 'playing' ? null : action.elapsedMs,
      };
    }

    case 'BLOCK':
      return { ...state, shakeItemId: action.itemId, blockerHighlightId: action.blockerId };

    case 'CLEAR_FEEDBACK':
      return { ...state, shakeItemId: null, blockerHighlightId: null };

    case 'UNDO':
      if (state.skills.undo <= 0) return state;
      return {
        ...state,
        drawer: action.snapshot.drawer.map((item) => state.usedPowerUpIds.includes(item.id)
          ? { ...item, powerUp: undefined }
          : item),
        tray: action.snapshot.tray,
        activeDrawerIndex: action.snapshot.activeDrawerIndex,
        phase: 'playing',
        matchedUids: [],
        hintItemId: null,
        shakeItemId: null,
        blockerHighlightId: null,
        comboCount: action.snapshot.comboCount,
        maxCombo: action.snapshot.maxCombo,
        lastMatchAt: action.snapshot.lastMatchAt,
        dangerSeen: action.snapshot.dangerSeen,
        dangerRecovered: action.snapshot.dangerRecovered,
        elapsedMsAtEnd: null,
        skills: { ...state.skills, undo: state.skills.undo - 1 },
        undoUsed: state.undoUsed + 1,
      };

    case 'SWAP':
      if (state.skills.swap <= 0 || state.phase !== 'playing' || state.matchedUids.length > 0) return state;
      return {
        ...state,
        drawer: action.drawer,
        skills: { ...state.skills, swap: state.skills.swap - 1 },
        swapUsed: state.swapUsed + 1,
        hintItemId: null,
      };

    case 'HINT':
      if (state.skills.hint <= 0 || state.phase !== 'playing' || !action.itemId) return state;
      return {
        ...state,
        hintItemId: action.itemId,
        skills: { ...state.skills, hint: state.skills.hint - 1 },
        hintUsed: state.hintUsed + 1,
      };

    case 'POWER_UP': {
      if (state.usedPowerUpIds.includes(action.itemId)) return state;
      const bonusTraySlots = action.power === 'space'
        ? Math.min(2, state.bonusTraySlots + 1)
        : state.bonusTraySlots;
      return {
        ...state,
        bonusTraySlots,
        usedPowerUpIds: [...state.usedPowerUpIds, action.itemId],
      };
    }

    case 'SWITCH_DRAWER':
      if (state.phase !== 'playing' || state.matchedUids.length > 0) return state;
      return {
        ...state,
        activeDrawerIndex: action.index,
        hintItemId: null,
        shakeItemId: null,
        blockerHighlightId: null,
      };

    case 'RESET':
      return makeInitial(action.level, action.skills);

    default:
      return state;
  }
}

function snapshot(state: GameState): Snapshot {
  return {
    drawer: state.drawer.map((item) => ({ ...item })),
    tray: state.tray.map((item) => ({ ...item })),
    activeDrawerIndex: state.activeDrawerIndex,
    comboCount: state.comboCount,
    maxCombo: state.maxCombo,
    lastMatchAt: state.lastMatchAt,
    dangerSeen: state.dangerSeen,
    dangerRecovered: state.dangerRecovered,
  };
}

interface SessionProps {
  level: LevelDef;
  initialSkills: SkillInventory;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  timerPaused?: boolean;
  onSkillSpent: (skill: SkillKey) => void;
}

export function useGameSession({ level, initialSkills, timerPaused = false, onSkillSpent }: SessionProps) {
  const [state, dispatch] = useReducer(reducer, undefined, () => makeInitial(level, initialSkills));
  const historyRef = useRef<Snapshot[]>([]);
  const feedbackTimer = useRef<number | null>(null);
  const powerToastTimer = useRef<number | null>(null);
  const xrayTimer = useRef<number | null>(null);
  const [powerToast, setPowerToast] = useState<DrawerPowerId | null>(null);
  const [xrayActive, setXrayActive] = useState(false);
  const [timeRewindPulse, setTimeRewindPulse] = useState(0);

  const [elapsedMs, setElapsedMs] = useState(0);
  const accumulatedMsRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');

  const elapsedNow = useCallback(() => {
    const startedAt = startedAtRef.current;
    if (startedAt === null) return accumulatedMsRef.current;
    return accumulatedMsRef.current + (performance.now() - startedAt);
  }, []);

  const resetClock = useCallback(() => {
    accumulatedMsRef.current = 0;
    startedAtRef.current = null;
    setElapsedMs(0);
  }, []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (powerToastTimer.current) window.clearTimeout(powerToastTimer.current);
      if (xrayTimer.current) window.clearTimeout(xrayTimer.current);
    };
  }, []);

  useEffect(() => {
    historyRef.current = [];
    setPowerToast(null);
    setXrayActive(false);
    setTimeRewindPulse(0);
    resetClock();
    dispatch({ type: 'RESET', level, skills: initialSkills });
    // Reset only when stage changes. Skill inventory changes during the same stage are already mirrored locally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id]);

  const timerShouldRun = state.phase === 'playing' && !timerPaused && pageVisible;
  useEffect(() => {
    if (!timerShouldRun) {
      if (startedAtRef.current !== null) {
        accumulatedMsRef.current = elapsedNow();
        startedAtRef.current = null;
        setElapsedMs(accumulatedMsRef.current);
      }
      return;
    }

    if (startedAtRef.current === null) startedAtRef.current = performance.now();
    const id = window.setInterval(() => setElapsedMs(elapsedNow()), 200);
    return () => window.clearInterval(id);
  }, [timerShouldRun, elapsedNow]);

  const rewindClock = useCallback((amountMs: number) => {
    const rewound = Math.max(0, elapsedNow() - amountMs);
    accumulatedMsRef.current = rewound;
    startedAtRef.current = timerShouldRun ? performance.now() : null;
    setElapsedMs(rewound);
  }, [elapsedNow, timerShouldRun]);

  const activeDrawerItems = useMemo(
    () => state.drawer.filter((item) => itemDrawerIndex(item) === state.activeDrawerIndex),
    [state.drawer, state.activeDrawerIndex],
  );
  const selectableIds = useMemo(() => getSelectableIds(activeDrawerItems), [activeDrawerItems]);
  const effectiveTrayCapacity = level.trayCapacity + state.bonusTraySlots;

  useEffect(() => {
    if (state.matchedUids.length === 0) return;
    playMatch();
    haptic('success');
    const timer = window.setTimeout(() => dispatch({
      type: 'CLEAR_MATCH',
      capacity: effectiveTrayCapacity,
      elapsedMs: Math.round(elapsedNow()),
    }), 360);
    return () => window.clearTimeout(timer);
  }, [state.matchedUids, effectiveTrayCapacity, elapsedNow]);

  const previousPhase = useRef<GamePhase>('playing');
  useEffect(() => {
    if (state.phase === previousPhase.current) return;
    if (state.phase === 'won') {
      playClear();
      haptic('success');
    } else if (state.phase === 'lost') {
      playGameOver();
      haptic('warning');
    }
    previousPhase.current = state.phase;
  }, [state.phase]);

  const showPowerToast = useCallback((power: DrawerPowerId) => {
    setPowerToast(power);
    if (powerToastTimer.current) window.clearTimeout(powerToastTimer.current);
    powerToastTimer.current = window.setTimeout(() => setPowerToast(null), 2100);
  }, []);

  const selectItem = useCallback((item: DrawerRuntimeItem) => {
    if (state.phase !== 'playing' || state.matchedUids.length > 0) return;
    if (itemDrawerIndex(item) !== state.activeDrawerIndex) return;
    if (!selectableIds.has(item.id)) {
      const blocker = getBlockingItems(item, activeDrawerItems)[0] ?? null;
      dispatch({ type: 'BLOCK', itemId: item.id, blockerId: blocker?.id ?? null });
      playBlocked();
      haptic('warning');
      if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
      feedbackTimer.current = window.setTimeout(() => dispatch({ type: 'CLEAR_FEEDBACK' }), 650);
      return;
    }

    let triggeredPower = item.powerUp && !state.usedPowerUpIds.includes(item.id)
      ? item.powerUp
      : null;
    let magnetItem: DrawerRuntimeItem | null = null;

    const drawerAfterPick = state.drawer.filter((entry) => entry.id !== item.id);
    const activeAfterPick = drawerAfterPick.filter((entry) => itemDrawerIndex(entry) === state.activeDrawerIndex);
    const previewAdded = addToTray(state.tray, item);
    const previewTray = previewAdded.tray;

    // A power should always do something useful. When its normal target is unavailable,
    // it gracefully falls back to X-ray and finally to the time rewind.
    if (triggeredPower === 'space' && state.bonusTraySlots >= 2) triggeredPower = 'time';
    if (triggeredPower === 'magnet') {
      const openIds = getSelectableIds(activeAfterPick);
      const trayCounts = new Map<string, number>();
      for (const trayItem of previewTray) {
        if (!trayItem.matching) trayCounts.set(trayItem.type, (trayCounts.get(trayItem.type) ?? 0) + 1);
      }
      const candidates = activeAfterPick
        .filter((entry) => openIds.has(entry.id) && !entry.powerUp && (trayCounts.get(entry.type) ?? 0) > 0)
        .sort((a, b) => (trayCounts.get(b.type) ?? 0) - (trayCounts.get(a.type) ?? 0) || b.layer - a.layer);
      const candidate = previewAdded.matchedUids.length === 0 ? (candidates[0] ?? null) : null;
      if (candidate) {
        const magnetPreview = addToTray(previewTray, candidate);
        const safeAfterPull = magnetPreview.matchedUids.length > 0
          || activeTrayCount(magnetPreview.tray) < effectiveTrayCapacity;
        if (safeAfterPull) magnetItem = candidate;
      }
      if (!magnetItem) triggeredPower = activeAfterPick.length > 0 ? 'xray' : 'time';
    }
    if (triggeredPower === 'xray' && activeAfterPick.length === 0) triggeredPower = 'time';

    historyRef.current.push(snapshot(state));
    if (historyRef.current.length > 30) historyRef.current.shift();
    playPick();
    haptic('light');
    dispatch({
      type: 'PICK',
      item,
      now: Date.now(),
      capacity: effectiveTrayCapacity + (triggeredPower === 'space' ? 1 : 0),
    });

    if (triggeredPower) {
      dispatch({
        type: 'POWER_UP',
        itemId: item.id,
        power: triggeredPower,
      });
      if (triggeredPower === 'time') {
        rewindClock(15_000);
        setTimeRewindPulse((value) => value + 1);
      }
      if (triggeredPower === 'xray') {
        setXrayActive(true);
        if (xrayTimer.current) window.clearTimeout(xrayTimer.current);
        xrayTimer.current = window.setTimeout(() => setXrayActive(false), 6_000);
      }
      if (triggeredPower === 'magnet' && magnetItem) {
        dispatch({
          type: 'PICK',
          item: magnetItem,
          now: Date.now() + 1,
          capacity: effectiveTrayCapacity,
        });
      }
      playSkill();
      haptic('success');
      showPowerToast(triggeredPower);
    }
  }, [state, selectableIds, activeDrawerItems, effectiveTrayCapacity, rewindClock, showPowerToast]);

  const switchDrawer = useCallback((index: number) => {
    const drawerCount = Math.max(1, level.drawerCount ?? 1);
    const safeIndex = Math.max(0, Math.min(drawerCount - 1, Math.floor(index)));
    if (safeIndex === state.activeDrawerIndex || state.phase !== 'playing' || state.matchedUids.length > 0) return;
    haptic('light');
    dispatch({ type: 'SWITCH_DRAWER', index: safeIndex });
  }, [level.drawerCount, state.activeDrawerIndex, state.phase, state.matchedUids.length]);

  const undo = useCallback(() => {
    if (state.skills.undo <= 0 || state.matchedUids.length > 0) return;
    const previous = historyRef.current.pop();
    if (!previous) return;
    playSkill();
    haptic('light');
    onSkillSpent('undo');
    dispatch({ type: 'UNDO', snapshot: previous });
  }, [state.skills.undo, state.matchedUids.length, onSkillSpent]);

  const swap = useCallback(() => {
    if (state.skills.swap <= 0 || state.phase !== 'playing' || state.matchedUids.length > 0) return;
    const nextActive = swapSelectable(activeDrawerItems);
    if (nextActive.every((item, index) => item.x === activeDrawerItems[index]?.x && item.y === activeDrawerItems[index]?.y)) return;
    const changed = new Map(nextActive.map((item) => [item.id, item]));
    const nextDrawer = state.drawer.map((item) => changed.get(item.id) ?? item);
    playSkill();
    haptic('light');
    onSkillSpent('swap');
    dispatch({ type: 'SWAP', drawer: nextDrawer });
  }, [activeDrawerItems, state.drawer, state.phase, state.matchedUids.length, state.skills.swap, onSkillSpent]);

  const useHint = useCallback(() => {
    if (state.skills.hint <= 0 || state.phase !== 'playing' || state.matchedUids.length > 0) return;
    const item = chooseHint(activeDrawerItems, state.tray);
    if (!item) return;
    playSkill();
    haptic('light');
    onSkillSpent('hint');
    dispatch({ type: 'HINT', itemId: item.id });
  }, [activeDrawerItems, state.tray, state.phase, state.matchedUids.length, state.skills.hint, onSkillSpent]);

  const replay = useCallback(() => {
    historyRef.current = [];
    previousPhase.current = 'playing';
    setPowerToast(null);
    setXrayActive(false);
    setTimeRewindPulse(0);
    if (xrayTimer.current) window.clearTimeout(xrayTimer.current);
    resetClock();
    dispatch({ type: 'RESET', level, skills: initialSkills });
  }, [level, initialSkills, resetClock]);

  const timingElapsed = state.elapsedMsAtEnd ?? elapsedMs;
  const currentStars = useMemo(() => starsForElapsed(level, timingElapsed), [level, timingElapsed]);
  const nextDropInMs = useMemo(() => nextStarDropMs(level, timingElapsed), [level, timingElapsed]);
  const earnedStars = state.phase === 'won' ? currentStars : 0;

  return {
    state,
    activeDrawerItems,
    selectableIds,
    selectItem,
    switchDrawer,
    undo,
    swap,
    useHint,
    replay,
    earnedStars,
    currentStars,
    elapsedMs: timingElapsed,
    nextDropInMs,
    powerToast,
    xrayActive,
    timeRewindPulse,
    effectiveTrayCapacity,
    canUndo: historyRef.current.length > 0 && state.skills.undo > 0 && state.matchedUids.length === 0,
  };
}
