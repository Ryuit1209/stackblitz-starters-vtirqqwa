import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Bot,
  Copy,
  Crown,
  Link2,
  LogOut,
  Medal,
  Plus,
  RefreshCw,
  Shield,
  Trophy,
  UserRound,
  UsersRound,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  calcFamilyRanking,
  calcRanking,
  formatRemaining,
  getRemainingMs,
  getTierById,
  getTierTheme,
  getUserRank,
  type BotProfile,
  type LeagueState,
} from '@/game/league';
import type { FamilyLeagueRoom } from '@/game/familyLeagueClient';
import type { FamilyLeagueStatus } from '@/game/useFamilyLeague';
import { LEAGUE_SIZE, PROMOTION_TOP } from '@/game/balance';
import TierEmblem from '@/components/TierEmblem';

interface Props {
  league: LeagueState | null;
  playerNickname: string;
  familyConfigured: boolean;
  familyRoom: FamilyLeagueRoom | null;
  familyUserId: string | null;
  familyStatus: FamilyLeagueStatus;
  familyError: string | null;
  onCreateFamily: () => Promise<unknown>;
  onJoinFamily: (code: string) => Promise<unknown>;
  onRefreshFamily: () => Promise<unknown>;
  onLeaveFamily: () => Promise<unknown>;
  onBack: () => void;
  onDismissResult: () => void;
}

const profileNames: Record<BotProfile, string> = {
  steady: '꾸준형',
  sprinter: '초반질주',
  closer: '막판추격',
  casual: '느긋형',
  skilled: '고수형',
};

function RankIcon({ place }: { place: number }) {
  if (place === 1) return <Crown size={17} />;
  if (place <= 3) return <Medal size={16} />;
  return <span>{place}</span>;
}

function FamilyLobby({
  configured,
  status,
  error,
  onCreate,
  onJoin,
}: {
  configured: boolean;
  status: FamilyLeagueStatus;
  error: string | null;
  onCreate: () => Promise<unknown>;
  onJoin: (code: string) => Promise<unknown>;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const cleanCode = code.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);

  const run = async (kind: 'create' | 'join') => {
    setBusy(kind);
    try {
      if (kind === 'create') await onCreate();
      else await onJoin(cleanCode);
    } catch {
      // The hook exposes the user-facing error inside this card.
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="family-lobby-card">
      <div className="family-lobby-visual"><UsersRound size={34} /></div>
      <p className="eyebrow">V8.3 FAMILY ONLINE</p>
      <h2>엄마와 같은 리그에서 경쟁!</h2>
      <p>한 명이 가족 리그를 만들고, 다른 폰에서 초대 코드 6자리를 입력하면 돼요.</p>

      {!configured ? (
        <div className="family-setup-notice">
          <WifiOff size={19} />
          <div>
            <strong>온라인 연결 1단계가 남았어요</strong>
            <span>Bolt에서 데이터베이스를 연결한 뒤 동봉된 FAMILY-ONLINE-SETUP.md를 따라 설정해주세요.</span>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="family-create-button"
            disabled={busy !== null || status === 'connecting'}
            onClick={() => void run('create')}
          >
            {busy === 'create' ? <RefreshCw className="spin" size={18} /> : <Plus size={18} />}
            가족 리그 만들기
          </button>

          <div className="family-or"><span />또는 엄마에게 받은 코드<span /></div>
          <div className="family-code-form">
            <input
              aria-label="가족 리그 초대 코드"
              value={cleanCode}
              maxLength={6}
              placeholder="ABC234"
              inputMode="text"
              autoCapitalize="characters"
              onChange={(event) => setCode(event.target.value)}
            />
            <button
              type="button"
              disabled={cleanCode.length !== 6 || busy !== null || status === 'connecting'}
              onClick={() => void run('join')}
            >
              {busy === 'join' ? <RefreshCw className="spin" size={17} /> : <Link2 size={17} />}
              참가
            </button>
          </div>
        </>
      )}

      {error && <div className="family-error" role="alert">{error}</div>}
      <small>계정 입력 없이 기기별 익명 참가자로 연결돼요. 앱 데이터를 지우면 가족방 연결도 풀릴 수 있어요.</small>
    </section>
  );
}

export default function LeagueScreen({
  league,
  playerNickname,
  familyConfigured,
  familyRoom,
  familyUserId,
  familyStatus,
  familyError,
  onCreateFamily,
  onJoinFamily,
  onRefreshFamily,
  onLeaveFamily,
  onBack,
  onDismissResult,
}: Props) {
  const [now, setNow] = useState(Date.now());
  const [mode, setMode] = useState<'solo' | 'family'>(() => familyRoom ? 'family' : 'solo');
  const [tab, setTab] = useState<'ranking' | 'record'>('ranking');
  const [copied, setCopied] = useState(false);
  const previousPlacesRef = useRef<Record<string, number> | null>(null);
  const [movement, setMovement] = useState<Record<string, number>>({});

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (familyRoom) setMode('family');
  }, [familyRoom]);

  useEffect(() => {
    previousPlacesRef.current = null;
    setMovement({});
  }, [mode, familyRoom?.id]);

  const activeLeague = mode === 'family' && familyRoom ? familyRoom.leagueState : league;
  const ranking = useMemo(() => {
    if (!activeLeague) return [];
    if (mode === 'family' && familyRoom) {
      return calcFamilyRanking(
        activeLeague,
        familyRoom.members.map((member) => ({
          userId: member.userId,
          nickname: member.nickname,
          role: member.role,
          score: member.score,
          scoreReachedAt: member.scoreReachedAt,
        })),
        familyUserId,
        now,
      );
    }
    return calcRanking(activeLeague, now, playerNickname);
  }, [activeLeague, familyRoom, familyUserId, mode, now, playerNickname]);

  useEffect(() => {
    if (ranking.length === 0) return;
    const currentPlaces = Object.fromEntries(ranking.map((entry, index) => [entry.id, index + 1]));
    const previous = previousPlacesRef.current;
    if (previous) {
      const nextMovement: Record<string, number> = {};
      for (const entry of ranking) {
        const before = previous[entry.id];
        const after = currentPlaces[entry.id];
        if (typeof before === 'number' && before !== after) nextMovement[entry.id] = before - after;
      }
      setMovement(nextMovement);
    }
    previousPlacesRef.current = currentPlaces;
  }, [ranking]);

  const copyCode = async () => {
    if (!familyRoom) return;
    try {
      await navigator.clipboard.writeText(familyRoom.code);
    } catch {
      window.prompt('이 코드를 엄마에게 알려주세요.', familyRoom.code);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const leaveFamily = async () => {
    if (!window.confirm('가족 리그 연결을 해제할까요? 방장이 나가면 이 방은 닫혀요.')) return;
    try {
      await onLeaveFamily();
      setMode('solo');
    } catch {
      // Keep the room visible so the hook's connection error can be read.
    }
  };

  if (!league) {
    return (
      <main className="screen-shell league-screen">
        <div className="league-loading">리그를 준비하는 중...</div>
        <button type="button" className="back-button" onClick={onBack}>← 홈</button>
      </main>
    );
  }

  const isFamilyMode = mode === 'family';

  return (
    <main className="screen-shell league-screen league-screen--arcade" style={{
      '--tier-primary': getTierTheme(activeLeague?.tierId ?? league.tierId).primary,
      '--tier-accent': getTierTheme(activeLeague?.tierId ?? league.tierId).accent,
      '--tier-bg': getTierTheme(activeLeague?.tierId ?? league.tierId).bg,
    } as React.CSSProperties}>
      <header className="screen-header league-page-header">
        <button type="button" className="back-button" onClick={onBack}>← 홈</button>
        <div>
          <h1>정리 리그</h1>
          <p>{isFamilyMode ? '가족 2명과 같은 AI 순위표에서 24시간 경쟁' : '실력대가 비슷한 AI 49명과 24시간 경쟁'}</p>
        </div>
      </header>

      <div className="league-mode-switch" role="tablist" aria-label="리그 종류">
        <button type="button" className={!isFamilyMode ? 'active' : ''} onClick={() => setMode('solo')}>
          <Bot size={16} /> AI 리그
        </button>
        <button type="button" className={isFamilyMode ? 'active' : ''} onClick={() => setMode('family')}>
          <UsersRound size={16} /> 가족 온라인
          {familyRoom && <i>{familyRoom.members.length}</i>}
        </button>
      </div>

      {isFamilyMode && !familyRoom ? (
        <FamilyLobby
          configured={familyConfigured}
          status={familyStatus}
          error={familyError}
          onCreate={onCreateFamily}
          onJoin={onJoinFamily}
        />
      ) : activeLeague ? (
        <LeagueBoard
          league={activeLeague}
          personalLeague={league}
          ranking={ranking}
          now={now}
          isFamilyMode={isFamilyMode}
          familyRoom={familyRoom}
          familyUserId={familyUserId}
          familyStatus={familyStatus}
          familyError={familyError}
          movement={movement}
          tab={tab}
          copied={copied}
          onTab={setTab}
          onCopy={() => void copyCode()}
          onRefresh={() => void onRefreshFamily().catch(() => undefined)}
          onLeave={() => void leaveFamily()}
        />
      ) : null}

      {!isFamilyMode && league.pendingResult && (
        <div className="modal-backdrop">
          <div className="result-modal season-result-modal">
            <div className="season-result-trophy"><Trophy size={34} /></div>
            <p className="eyebrow">시즌 종료</p>
            <h2>{league.pendingResult.finalRank}위 / 50명</h2>
            {league.pendingResult.promoted ? (
              <>
                <div className="promotion-transition">
                  <span>{getTierById(league.pendingResult.oldTierId).name}</span>
                  <ArrowUp size={24} />
                  <strong>{getTierById(league.pendingResult.newTierId).name}</strong>
                </div>
                <p>승급했어요! 새로운 리그가 열렸습니다. ✨</p>
              </>
            ) : (
              <p>이번 시즌은 현재 리그를 유지해요. 다음 시즌에 다시 도전해보세요!</p>
            )}
            <button type="button" className="primary-button" onClick={onDismissResult}>새 시즌 시작</button>
          </div>
        </div>
      )}
    </main>
  );
}

function LeagueBoard({
  league,
  personalLeague,
  ranking,
  now,
  isFamilyMode,
  familyRoom,
  familyUserId,
  familyStatus,
  familyError,
  movement,
  tab,
  copied,
  onTab,
  onCopy,
  onRefresh,
  onLeave,
}: {
  league: LeagueState;
  personalLeague: LeagueState;
  ranking: ReturnType<typeof calcRanking>;
  now: number;
  isFamilyMode: boolean;
  familyRoom: FamilyLeagueRoom | null;
  familyUserId: string | null;
  familyStatus: FamilyLeagueStatus;
  familyError: string | null;
  movement: Record<string, number>;
  tab: 'ranking' | 'record';
  copied: boolean;
  onTab: (tab: 'ranking' | 'record') => void;
  onCopy: () => void;
  onRefresh: () => void;
  onLeave: () => void;
}) {
  const tier = getTierById(league.tierId);
  const rank = getUserRank(ranking);
  const current = ranking.find((entry) => entry.isUser);
  const familyRival = ranking.find((entry) => entry.isFamily && !entry.isUser);
  const rivalRank = familyRival ? ranking.findIndex((entry) => entry.id === familyRival.id) + 1 : null;
  const userScore = current?.score ?? 0;
  const tenthScore = ranking[PROMOTION_TOP - 1]?.score ?? 0;
  const gap = rank <= PROMOTION_TOP ? 0 : Math.max(0, tenthScore - userScore);
  const expired = getRemainingMs(league, now) <= 0;

  const familyRaceCopy = !familyRival
    ? '엄마에게 초대 코드를 보내면 AI 한 자리를 대신해 참가해요.'
    : userScore === familyRival.score
      ? `${familyRival.name}님과 ⭐ ${userScore}점으로 동점!`
      : rank < (rivalRank ?? rank)
        ? `${familyRival.name}님보다 ${Math.max(1, (rivalRank ?? rank) - rank)}위 앞서는 중!`
        : `${familyRival.name}님까지 ⭐ ${Math.max(0, familyRival.score - userScore)}점 차이`;

  return (
    <section className="league-board-frame">
      {isFamilyMode && familyRoom && (
        <div className="family-room-bar">
          <span className={`family-live-dot ${familyStatus === 'ready' ? 'online' : ''}`} />
          <strong>{familyStatus === 'offline' ? '오프라인 · 나중에 동기화' : familyStatus === 'connecting' ? '동기화 중…' : '가족 리그 연결됨'}</strong>
          <span>{familyRoom.members.length}/2명</span>
          <button type="button" onClick={onCopy} title="초대 코드 복사">
            <Copy size={14} /> {copied ? '복사됨!' : familyRoom.code}
          </button>
        </div>
      )}

      <div className="league-board-top">
        <TierEmblem tier={tier} />
        <div className="league-board-tier">
          <small>{isFamilyMode ? '가족 시즌 티어' : '현재 티어'}</small>
          <strong>{tier.name}</strong>
          <span>{isFamilyMode ? `가족 ${familyRoom?.members.length ?? 1}명 + AI ${LEAGUE_SIZE - (familyRoom?.members.length ?? 1)}명` : `상위 ${PROMOTION_TOP}명 승급`}</span>
        </div>
        <div className="league-board-coins"><Shield size={16} /> {rank}위</div>
      </div>

      <div className="league-tabs" role="tablist">
        <button type="button" className={tab === 'ranking' ? 'active' : ''} onClick={() => onTab('ranking')}>현재 랭킹</button>
        <button type="button" className={tab === 'record' ? 'active' : ''} onClick={() => onTab('record')}>{isFamilyMode ? '가족 정보' : '내 기록'}</button>
      </div>

      {tab === 'ranking' ? (
        <>
          <div className="league-user-strip">
            <span className="league-avatar league-avatar--user"><UserRound size={19} /></span>
            <div><small>{isFamilyMode ? '가족 리그 · 나' : '나의 참가자'}</small><strong>{current?.name ?? '정리새싹'}</strong></div>
            <b>⭐ {userScore}</b>
            <em>{rank}위 / {LEAGUE_SIZE}</em>
          </div>

          <div className={`league-promo-bar ${isFamilyMode ? 'league-promo-bar--family' : ''}`}>
            {isFamilyMode
              ? <><UsersRound size={15} /> {familyRaceCopy}</>
              : rank <= PROMOTION_TOP
                ? <><ArrowUp size={15} /> 현재 승급권이에요. 시즌 종료까지 지키면 승급!</>
                : <>10위까지 ⭐ {gap}점 차이</>}
          </div>

          {expired && <div className="family-season-ended">시즌 종료! 마지막 순위가 확정됐어요.</div>}

          <section className="ranking-list ranking-list--gameboard">
            {ranking.map((entry, index) => {
              const place = index + 1;
              const bot = entry.isFamily ? null : league.bots.find((candidate) => candidate.id === entry.id);
              return (
                <div key={entry.id}>
                  {place === PROMOTION_TOP + 1 && <div className="promotion-line"><span />TOP 10<span /></div>}
                  <div className={`ranking-row ranking-row--arcade ${entry.isUser ? 'ranking-row--user' : ''} ${entry.isFamily && !entry.isUser ? 'ranking-row--family' : ''} ${place <= PROMOTION_TOP ? 'ranking-row--promotion' : ''}`}>
                    <b className="ranking-row__place"><RankIcon place={place} /></b>
                    <span className={`league-avatar ${entry.isUser ? 'league-avatar--user' : entry.isFamily ? 'league-avatar--family' : ''}`}>
                      {entry.isUser ? <UserRound size={16} /> : entry.isFamily ? <UsersRound size={16} /> : <Bot size={16} />}
                    </span>
                    <span className="ranking-row__name">
                      <strong>{entry.name}{entry.isUser ? ' (나)' : ''}</strong>
                      <small>{entry.isUser ? 'PLAYER · 나' : entry.isFamily ? 'FAMILY · 가족' : bot ? `AI · ${profileNames[bot.profile]}` : 'AI'}</small>
                    </span>
                    {movement[entry.id] ? (
                      <em className={`ranking-row__move ${movement[entry.id] > 0 ? 'ranking-row__move--up' : 'ranking-row__move--down'}`}>
                        {movement[entry.id] > 0 ? '↑' : '↓'}{Math.abs(movement[entry.id])}
                      </em>
                    ) : <span className="ranking-row__move ranking-row__move--still">·</span>}
                    <strong className="ranking-row__score">⭐ {entry.score}</strong>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      ) : isFamilyMode && familyRoom ? (
        <div className="family-info-panel">
          <div className="family-versus-grid">
            {familyRoom.members.map((member) => {
              const memberEntry = ranking.find((entry) => entry.id === `family_${member.userId}`);
              const memberRank = memberEntry ? ranking.findIndex((entry) => entry.id === memberEntry.id) + 1 : LEAGUE_SIZE;
              return (
                <div key={member.userId} className={member.userId === familyUserId ? 'me' : ''}>
                  <span>{member.userId === familyUserId ? '나' : '가족'}</span>
                  <strong>{member.nickname}</strong>
                  <b>{memberRank}위</b>
                  <small>⭐ {member.score}</small>
                </div>
              );
            })}
            {familyRoom.members.length < 2 && (
              <button type="button" className="family-empty-seat" onClick={onCopy}>
                <Plus size={20} /><strong>엄마 초대하기</strong><small>코드 {familyRoom.code}</small>
              </button>
            )}
          </div>
          <div className="family-info-actions">
            <button type="button" onClick={onRefresh}><RefreshCw size={15} /> 새로고침</button>
            <button type="button" className="danger" onClick={onLeave}><LogOut size={15} /> 연결 해제</button>
          </div>
          {familyError && <div className="family-error">{familyError}</div>}
        </div>
      ) : (
        <div className="league-record-panel">
          <div><span>최고 티어</span><strong>{getTierById(personalLeague.highestTierId).name}</strong></div>
          <div><span>현재 시즌</span><strong>{rank}위</strong></div>
          <div><span>챌린저 최고</span><strong>{personalLeague.challengerBestRank ? `${personalLeague.challengerBestRank}위` : '아직 없음'}</strong></div>
          <div><span>챌린저 1위</span><strong>{personalLeague.challengerWins}회</strong></div>
        </div>
      )}

      <div className="league-board-footer">
        <span><Wifi size={12} /> 시즌 종료까지 {formatRemaining(getRemainingMs(league, now))}</span>
        <small>{isFamilyMode
          ? '스테이지에서 얻은 최고 별점만 가족 점수에 반영돼요. 연결이 끊겨도 점수는 저장했다가 다시 전송합니다.'
          : 'AI도 서로 점수를 올리며 순위가 바뀝니다. 현재 내 점수를 보고 바로 따라붙도록 조작하지 않습니다.'}</small>
      </div>
    </section>
  );
}
