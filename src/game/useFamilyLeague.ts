import { useCallback, useEffect, useRef, useState } from 'react';
import type { LeagueState } from '@/game/league';
import {
  createFamilyLeagueRoom,
  ensureAnonymousSession,
  familyOnlineConfigured,
  fetchFamilyLeagueRoom,
  flushFamilyStars,
  forgetFamilyRoom,
  getStoredFamilyRoomId,
  joinFamilyLeagueRoom,
  leaveFamilyLeagueRoom,
  queueFamilyStars,
  updateFamilyNickname,
  type FamilyLeagueRoom,
} from '@/game/familyLeagueClient';

export type FamilyLeagueStatus = 'unconfigured' | 'connecting' | 'ready' | 'offline' | 'error';

function friendlyError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return '가족 리그를 불러오지 못했어요.';
}

export function useFamilyLeague(nickname: string) {
  const [room, setRoom] = useState<FamilyLeagueRoom | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [status, setStatus] = useState<FamilyLeagueStatus>(familyOnlineConfigured ? 'connecting' : 'unconfigured');
  const [error, setError] = useState<string | null>(null);
  const serialRef = useRef<Promise<unknown>>(Promise.resolve());
  const nicknameRef = useRef(nickname);

  nicknameRef.current = nickname;

  const runSerial = useCallback(<T,>(task: () => Promise<T>) => {
    const next = serialRef.current.then(task, task);
    serialRef.current = next.catch(() => undefined);
    return next;
  }, []);

  const loadRoom = useCallback((roomId?: string | null) => runSerial(async () => {
    if (!familyOnlineConfigured) {
      setStatus('unconfigured');
      return null;
    }

    setStatus((current) => current === 'ready' ? current : 'connecting');
    try {
      const session = await ensureAnonymousSession();
      setUserId(session.userId);
      const targetId = roomId ?? room?.id ?? getStoredFamilyRoomId();
      if (!targetId) {
        setRoom(null);
        setError(null);
        setStatus('ready');
        return null;
      }

      let fresh = await fetchFamilyLeagueRoom(targetId);
      const flushed = await flushFamilyStars(targetId, nicknameRef.current);
      if (flushed) fresh = flushed;
      setRoom(fresh);
      setError(null);
      setStatus('ready');
      return fresh;
    } catch (reason) {
      const message = friendlyError(reason);
      if (message.includes('참가') || message.includes('찾을 수 없')) {
        forgetFamilyRoom();
        setRoom(null);
      }
      setError(message);
      setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      throw reason;
    }
  }), [room?.id, runSerial]);

  useEffect(() => {
    if (!familyOnlineConfigured) return;
    void loadRoom().catch(() => undefined);
  }, [loadRoom]);

  useEffect(() => {
    if (!room?.id || !familyOnlineConfigured) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadRoom(room.id).catch(() => undefined);
    }, 15_000);
    return () => window.clearInterval(id);
  }, [room?.id, loadRoom]);

  useEffect(() => {
    if (!familyOnlineConfigured) return;
    const online = () => void loadRoom().catch(() => undefined);
    const offline = () => setStatus('offline');
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [loadRoom]);

  useEffect(() => {
    if (!room?.id || status !== 'ready') return;
    const me = room.members.find((member) => member.userId === userId);
    const clean = nickname.trim().slice(0, 12) || '정리새싹';
    if (!me || me.nickname === clean) return;
    const id = window.setTimeout(() => {
      void runSerial(async () => {
        const updated = await updateFamilyNickname(room.id, clean);
        setRoom(updated);
      }).catch((reason) => setError(friendlyError(reason)));
    }, 600);
    return () => window.clearTimeout(id);
  }, [nickname, room, runSerial, status, userId]);

  const createRoom = useCallback((baseLeague: LeagueState) => runSerial(async () => {
    setStatus('connecting');
    setError(null);
    try {
      if (room?.id) {
        await leaveFamilyLeagueRoom(room.id);
        setRoom(null);
      }
      const session = await ensureAnonymousSession();
      const created = await createFamilyLeagueRoom(baseLeague, nicknameRef.current);
      setUserId(session.userId);
      setRoom(created);
      setStatus('ready');
      return created;
    } catch (reason) {
      setError(friendlyError(reason));
      setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      throw reason;
    }
  }), [room?.id, runSerial]);

  const joinRoom = useCallback((code: string) => runSerial(async () => {
    setStatus('connecting');
    setError(null);
    try {
      if (room?.id) {
        await leaveFamilyLeagueRoom(room.id);
        setRoom(null);
      }
      const session = await ensureAnonymousSession();
      const joined = await joinFamilyLeagueRoom(code, nicknameRef.current);
      setUserId(session.userId);
      setRoom(joined);
      setStatus('ready');
      return joined;
    } catch (reason) {
      setError(friendlyError(reason));
      setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      throw reason;
    }
  }), [room?.id, runSerial]);

  const submitStars = useCallback((levelId: number, stars: number) => {
    if (!room?.id) return Promise.resolve(null);
    queueFamilyStars(room.id, levelId, stars);
    setRoom((current) => {
      if (!current || !userId) return current;
      return {
        ...current,
        members: current.members.map((member) => {
          if (member.userId !== userId) return member;
          const previous = member.levelStars[levelId] ?? 0;
          const best = Math.max(previous, stars);
          return {
            ...member,
            score: member.score + Math.max(0, best - previous),
            scoreReachedAt: Date.now(),
            levelStars: { ...member.levelStars, [levelId]: best },
          };
        }),
      };
    });
    return loadRoom(room.id).catch(() => null);
  }, [loadRoom, room?.id, userId]);

  const leaveRoom = useCallback(() => runSerial(async () => {
    if (!room?.id) {
      forgetFamilyRoom();
      setRoom(null);
      return;
    }
    setStatus('connecting');
    try {
      await leaveFamilyLeagueRoom(room.id);
      setRoom(null);
      setError(null);
      setStatus('ready');
    } catch (reason) {
      setError(friendlyError(reason));
      setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      throw reason;
    }
  }), [room?.id, runSerial]);

  return {
    configured: familyOnlineConfigured,
    room,
    userId,
    status,
    error,
    createRoom,
    joinRoom,
    submitStars,
    leaveRoom,
    refresh: () => loadRoom(),
  };
}
