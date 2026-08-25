import { createLeague, type LeagueState } from '@/game/league';

const SESSION_KEY = 'tidy-drawer:family-session-v1';
const ROOM_KEY = 'tidy-drawer:family-room-v1';
const PENDING_KEY = 'tidy-drawer:family-pending-v1';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/$/, '');
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  ?? import.meta.env.VITE_SUPABASE_ANON_KEY
  ?? ''
).trim();

export const familyOnlineConfigured = Boolean(supabaseUrl && supabaseKey);

export type FamilyMemberRole = 'host' | 'family';

export interface FamilyLeagueMember {
  userId: string;
  nickname: string;
  role: FamilyMemberRole;
  score: number;
  scoreReachedAt: number;
  levelStars: Record<number, number>;
  joinedAt: string;
}

export interface FamilyLeagueRoom {
  id: string;
  code: string;
  ownerId: string;
  createdAt: string;
  expiresAt: string;
  leagueState: LeagueState;
  members: FamilyLeagueMember[];
}

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userId: string;
}

interface AuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  user?: { id?: string };
}

type PendingScores = Record<string, Record<string, number>>;

export class FamilyLeagueError extends Error {
  constructor(
    message: string,
    readonly code = 'family-online-error',
  ) {
    super(message);
    this.name = 'FamilyLeagueError';
  }
}

function cleanNickname(value: string) {
  return value.trim().slice(0, 12) || '정리새싹';
}

function storageGet<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : null;
  } catch {
    return null;
  }
}

function storageSet(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The game remains playable when storage is unavailable.
  }
}

function storageRemove(key: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function saveSession(payload: AuthResponse, previous?: StoredSession | null): StoredSession {
  const userId = payload.user?.id ?? previous?.userId;
  if (!payload.access_token || !payload.refresh_token || !userId) {
    throw new FamilyLeagueError('온라인 참가자 인증 응답이 올바르지 않아요.', 'invalid-auth-response');
  }
  const expiresAt = payload.expires_at
    ? payload.expires_at * 1000
    : Date.now() + Math.max(60, payload.expires_in ?? 3600) * 1000;
  const session: StoredSession = {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt,
    userId,
  };
  storageSet(SESSION_KEY, session);
  return session;
}

async function parseFailure(response: Response) {
  let message = `온라인 서버 오류 (${response.status})`;
  let code = `http-${response.status}`;
  try {
    const body = await response.json() as {
      message?: string;
      error?: string;
      error_description?: string;
      code?: string;
      details?: string;
    };
    message = body.message ?? body.error_description ?? body.details ?? body.error ?? message;
    code = body.code ?? code;
  } catch {
    // Keep the status-based fallback.
  }
  return new FamilyLeagueError(message, code);
}

async function timedFetch(url: string, init: RequestInit) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new FamilyLeagueError('온라인 연결 시간이 초과됐어요.', 'timeout');
    }
    throw new FamilyLeagueError('인터넷 연결을 확인해주세요.', 'network');
  } finally {
    window.clearTimeout(timeout);
  }
}

async function authPost(path: string, body: Record<string, unknown>) {
  const response = await timedFetch(`${supabaseUrl}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await parseFailure(response);
  return await response.json() as AuthResponse;
}

export async function ensureAnonymousSession(): Promise<StoredSession> {
  if (!familyOnlineConfigured) {
    throw new FamilyLeagueError('Bolt에서 온라인 데이터베이스 연결이 필요해요.', 'not-configured');
  }

  const stored = storageGet<StoredSession>(SESSION_KEY);
  if (stored?.accessToken && stored.userId && stored.expiresAt > Date.now() + 60_000) return stored;

  if (stored?.refreshToken) {
    try {
      const refreshed = await authPost('token?grant_type=refresh_token', { refresh_token: stored.refreshToken });
      return saveSession(refreshed, stored);
    } catch {
      storageRemove(SESSION_KEY);
    }
  }

  const created = await authPost('signup', {
    data: { app: 'tidy-drawer', account_kind: 'family-player' },
  });
  return saveSession(created);
}

async function rpc<T>(name: string, parameters: Record<string, unknown>, retry = true): Promise<T> {
  const session = await ensureAnonymousSession();
  const response = await timedFetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(parameters),
  });

  if (response.status === 401 && retry) {
    storageRemove(SESSION_KEY);
    return rpc<T>(name, parameters, false);
  }
  if (!response.ok) throw await parseFailure(response);
  return await response.json() as T;
}

function assertRoom(value: FamilyLeagueRoom): FamilyLeagueRoom {
  if (!value || typeof value.id !== 'string' || typeof value.code !== 'string'
    || !value.leagueState || !Array.isArray(value.members)) {
    throw new FamilyLeagueError('가족 리그 데이터가 올바르지 않아요.', 'invalid-room');
  }
  return value;
}

export function getStoredFamilyRoomId() {
  return storageGet<{ roomId?: string }>(ROOM_KEY)?.roomId ?? null;
}

export function rememberFamilyRoom(roomId: string) {
  storageSet(ROOM_KEY, { roomId });
}

export function forgetFamilyRoom() {
  storageRemove(ROOM_KEY);
}

export async function createFamilyLeagueRoom(baseLeague: LeagueState, nickname: string) {
  const fresh = createLeague(baseLeague.tierId, Date.now(), baseLeague.skillAnchor);
  const room = await rpc<FamilyLeagueRoom>('tidy_family_create', {
    p_nickname: cleanNickname(nickname),
    p_league_state: {
      ...fresh,
      userScore: 0,
      seasonLevelStars: {},
      pendingResult: null,
      lastProcessedSeasonId: null,
    },
  });
  rememberFamilyRoom(room.id);
  return assertRoom(room);
}

export async function joinFamilyLeagueRoom(code: string, nickname: string) {
  const normalized = code.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
  if (normalized.length !== 6) throw new FamilyLeagueError('초대 코드 6자리를 입력해주세요.', 'invalid-code');
  const room = await rpc<FamilyLeagueRoom>('tidy_family_join', {
    p_code: normalized,
    p_nickname: cleanNickname(nickname),
  });
  rememberFamilyRoom(room.id);
  return assertRoom(room);
}

export async function fetchFamilyLeagueRoom(roomId: string) {
  return assertRoom(await rpc<FamilyLeagueRoom>('tidy_family_get', { p_league_id: roomId }));
}

async function submitFamilyStars(roomId: string, levelId: number, stars: number, nickname: string) {
  return assertRoom(await rpc<FamilyLeagueRoom>('tidy_family_submit_stars', {
    p_league_id: roomId,
    p_level_id: Math.max(1, Math.min(500, Math.floor(levelId))),
    p_stars: Math.max(1, Math.min(3, Math.floor(stars))),
    p_nickname: cleanNickname(nickname),
  }));
}

export async function updateFamilyNickname(roomId: string, nickname: string) {
  return assertRoom(await rpc<FamilyLeagueRoom>('tidy_family_set_nickname', {
    p_league_id: roomId,
    p_nickname: cleanNickname(nickname),
  }));
}

export async function leaveFamilyLeagueRoom(roomId: string) {
  await rpc<boolean>('tidy_family_leave', { p_league_id: roomId });
  forgetFamilyRoom();
}

function readPending(): PendingScores {
  return storageGet<PendingScores>(PENDING_KEY) ?? {};
}

function writePending(value: PendingScores) {
  const hasAny = Object.values(value).some((levels) => Object.keys(levels).length > 0);
  if (hasAny) storageSet(PENDING_KEY, value);
  else storageRemove(PENDING_KEY);
}

export function queueFamilyStars(roomId: string, levelId: number, stars: number) {
  const pending = readPending();
  const levels = pending[roomId] ?? {};
  const key = String(Math.max(1, Math.min(500, Math.floor(levelId))));
  levels[key] = Math.max(levels[key] ?? 0, Math.max(1, Math.min(3, Math.floor(stars))));
  pending[roomId] = levels;
  writePending(pending);
}

export async function flushFamilyStars(roomId: string, nickname: string) {
  const pending = readPending();
  const levels = pending[roomId] ?? {};
  let latest: FamilyLeagueRoom | null = null;

  for (const [levelId, stars] of Object.entries(levels).sort((a, b) => Number(a[0]) - Number(b[0]))) {
    latest = await submitFamilyStars(roomId, Number(levelId), stars, nickname);
    const current = readPending();
    if (current[roomId]) {
      delete current[roomId][levelId];
      if (Object.keys(current[roomId]).length === 0) delete current[roomId];
      writePending(current);
    }
  }

  return latest;
}
