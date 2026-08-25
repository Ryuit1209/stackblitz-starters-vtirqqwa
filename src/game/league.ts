import { BOT_COUNT, LEAGUE_SIZE, PROMOTION_TOP, SEASON_DURATION_MS } from '@/game/balance';

export type BotProfile = 'steady' | 'sprinter' | 'closer' | 'casual' | 'skilled';

export interface TierDef {
  id: string;
  name: string;
  family: string;
  division?: 'I' | 'II' | 'III';
  difficulty: number;
  theme: {
    primary: string;
    accent: string;
    bg: string;
    glow: string;
  };
}

export interface LeagueBot {
  id: string;
  name: string;
  profile: BotProfile;
  skill: number;
  activity: number;
  consistency: number;
  targetScore: number;
  tieBreaker: number;
}

export interface SeasonResult {
  seasonId: string;
  finalRank: number;
  promoted: boolean;
  oldTierId: string;
  newTierId: string;
}

export interface LeagueState {
  tierId: string;
  seasonId: string;
  seasonStartTime: number;
  seasonEndTime: number;
  userScore: number;
  userScoreReachedAt: number;
  seasonLevelStars: Record<number, number>;
  bots: LeagueBot[];
  seed: number;
  lastProcessedSeasonId: string | null;
  pendingResult: SeasonResult | null;
  highestTierId: string;
  challengerBestRank: number | null;
  challengerWins: number;
  challengerSeasons: number;
  skillAnchor: number;
}

export interface RankingEntry {
  id: string;
  name: string;
  score: number;
  isUser: boolean;
  tie: number;
  profile?: BotProfile;
  isFamily?: boolean;
  familyRole?: 'host' | 'family';
}

export interface FamilyRankingMember {
  userId: string;
  nickname: string;
  role: 'host' | 'family';
  score: number;
  scoreReachedAt: number;
}

const FAMILIES = [
  ['iron', '아이언', '#6C6A67', '#B2ADA6', '#EEEAE4', '#4E4B48'],
  ['bronze', '브론즈', '#9A623F', '#D7A276', '#F6E9DD', '#74452D'],
  ['silver', '실버', '#71808B', '#C8D2D8', '#F1F5F7', '#53616B'],
  ['gold', '골드', '#B98227', '#F1C75B', '#FFF3CB', '#8F6217'],
  ['platinum', '플래티넘', '#458A84', '#8ED3CA', '#E4F5F2', '#2F6B66'],
  ['diamond', '다이아몬드', '#5D79B8', '#AFC5F4', '#EAF0FF', '#405B99'],
  ['master', '마스터', '#7956A8', '#C6A6EC', '#F2E9FF', '#593A82'],
] as const;

export const TIERS: TierDef[] = [
  ...FAMILIES.flatMap(([key, ko, primary, accent, bg, glow], familyIndex) =>
    (['I', 'II', 'III'] as const).map((division, divisionIndex) => ({
      id: `${key}-${division.toLowerCase()}`,
      name: `${ko} ${division}`,
      family: ko,
      division,
      difficulty: familyIndex * 3 + divisionIndex,
      theme: { primary, accent, bg, glow },
    }))
  ),
  {
    id: 'challenger',
    name: '챌린저',
    family: '챌린저',
    difficulty: 21,
    theme: { primary: '#2D2A63', accent: '#8EE8FF', bg: '#EDF4FF', glow: '#6A5CFF' },
  },
];

export const BOT_NAMES = [
  '정리왕', '깔끔한하루', '서랍마스터', '차곡차곡', '퍼즐친구', '오늘도정리', '별모으기', '정리요정', '반짝서랍', '세개완성',
  '포근한방', '정돈습관', '살림고수', '한칸더', '정리시간', '서랍탐험', '깔끔한별', '정리한스푼', '따뜻한서랍', '조용한정리',
  '퍼즐한판', '소소정리', '빈칸찾기', '세트완성', '반듯반듯', '포개기왕', '정리노트', '반짝정돈', '여유한칸', '오늘의퍼즐',
  '서랍산책', '물건찾기', '차분한손', '정리한번', '세칸요정', '작은성취', '정돈메이트', '정리소풍', '퍼즐산책', '한번더',
  '깔끔메이트', '서랍친구', '정리루틴', '포근퍼즐', '별빛정리', '정리연습', '빈칸메이커', '서랍한칸', '정돈달인', '퍼즐정리',
  '조각정리', '한칸여유', '반짝정리', '정돈왕', '서랍별', '느긋정리', '차곡별', '깔끔퍼즐', '오늘한칸', '정리마음',
];

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function rngFactory(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashSeed(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getTierById(id: string): TierDef {
  return TIERS.find((tier) => tier.id === id) ?? TIERS[0];
}

export function tierIndex(id: string) {
  const idx = TIERS.findIndex((tier) => tier.id === id);
  return idx < 0 ? 0 : idx;
}

export function nextTierId(id: string) {
  const idx = tierIndex(id);
  return TIERS[Math.min(TIERS.length - 1, idx + 1)].id;
}

export function getTierTheme(id: string) {
  return getTierById(id).theme;
}

function seasonId(now: number, seed: number) {
  return `season_${new Date(now).toISOString().slice(0, 10)}_${seed.toString(36)}`;
}

/**
 * Bots are generated from the player's observed star skill only at season start.
 * They never peek at the user's live score, so the race feels adaptive without
 * doing the unfair "user 100 -> bot 101" trick.
 */
function createBots(tierId: string, seed: number, playerSkill: number): LeagueBot[] {
  const rng = rngFactory(seed);
  const tier = getTierById(tierId);
  const tierFactor = tier.difficulty / 21;
  const anchor = clamp01(playerSkill * 0.72 + tierFactor * 0.28);
  const profiles: BotProfile[] = ['steady', 'sprinter', 'closer', 'casual', 'skilled'];
  const names = [...BOT_NAMES].sort(() => rng() - 0.5).slice(0, BOT_COUNT);

  return Array.from({ length: BOT_COUNT }, (_, index) => {
    const profileRoll = rng();
    const profile: BotProfile = profileRoll < 0.14
      ? 'casual'
      : profileRoll < 0.32
        ? 'sprinter'
        : profileRoll < 0.50
          ? 'closer'
          : profileRoll < 0.82
            ? 'steady'
            : 'skilled';

    const skillSpread = (rng() - 0.5) * (0.34 - tierFactor * 0.08);
    const skill = clamp01(anchor + skillSpread + (profile === 'skilled' ? 0.08 : profile === 'casual' ? -0.08 : 0));
    const activity = clamp01(0.48 + rng() * 0.50 + (profile === 'casual' ? -0.16 : profile === 'sprinter' ? 0.07 : 0));
    const consistency = clamp01(0.58 + rng() * 0.40 + (profile === 'steady' ? 0.08 : 0));

    // A season should feel like an actual race, not a ladder the player clears in two perfect stages.
    // Even the opening league has meaningful score spacing; higher tiers widen it further.
    const base = 52 + tier.difficulty * 2.5;
    const profileBonus = profile === 'skilled' ? 7 : profile === 'casual' ? -7 : profile === 'closer' ? 3 : 0;
    const tieBreaker = rng();
    const fieldSpread = Math.pow(tieBreaker, 1.45) * 58;
    const targetScore = Math.max(36, Math.round(base + skill * 38 + activity * 22 + profileBonus + fieldSpread + (rng() - 0.5) * 18));

    return {
      id: `bot_${seed}_${index}`,
      name: names[index] ?? `도전자 ${index + 1}`,
      profile: profiles.includes(profile) ? profile : 'steady',
      skill,
      activity,
      consistency,
      targetScore,
      tieBreaker,
    };
  });
}

function botProgress(bot: LeagueBot, progress: number) {
  const p = clamp01(progress);
  const consistencyExponent = 1.08 - (bot.consistency - 0.5) * 0.35;
  const base = Math.pow(p, Math.max(0.72, consistencyExponent));

  switch (bot.profile) {
    case 'sprinter': return 1 - Math.pow(1 - base, 2.15);
    case 'closer': return Math.pow(base, 1.85);
    case 'casual': return Math.pow(base, 1.22) * 0.96;
    case 'skilled': return Math.pow(base, 0.9);
    default: return base;
  }
}

export function createLeague(tierId = TIERS[0].id, now = Date.now(), playerSkill = 0.5): LeagueState {
  const skillAnchor = clamp01(playerSkill);
  const seed = hashSeed(`${tierId}:${now}:${Math.floor(skillAnchor * 100)}`);
  const id = seasonId(now, seed);
  return {
    tierId,
    seasonId: id,
    seasonStartTime: now,
    seasonEndTime: now + SEASON_DURATION_MS,
    userScore: 0,
    userScoreReachedAt: now,
    seasonLevelStars: {},
    bots: createBots(tierId, seed, skillAnchor),
    seed,
    lastProcessedSeasonId: null,
    pendingResult: null,
    highestTierId: tierId,
    challengerBestRank: null,
    challengerWins: 0,
    challengerSeasons: 0,
    skillAnchor,
  };
}

export function calcRanking(league: LeagueState, now = Date.now(), userName = '정리새싹'): RankingEntry[] {
  const duration = Math.max(1, league.seasonEndTime - league.seasonStartTime);
  const progress = clamp01((now - league.seasonStartTime) / duration);
  const bots: RankingEntry[] = league.bots.map((bot) => {
    const curve = botProgress(bot, progress);
    // Each rival has an independent opening pace. Spreading this opening field makes each rank
    // worth fighting for instead of packing ten bots into a 2~3 point band.
    const openingScore = Math.min(
      bot.targetScore,
      Math.round(6 + bot.tieBreaker * 64 + bot.skill * 7 + bot.activity * 4),
    );
    const rawScore = Math.max(0, Math.min(bot.targetScore, openingScore + (bot.targetScore - openingScore) * curve));
    // Different profiles post results in small 1~3 point bursts, so bots visibly overtake one another.
    const bundle = bot.profile === 'casual' ? 3 : bot.profile === 'sprinter' || bot.profile === 'closer' ? 2 : 1;
    const score = Math.min(bot.targetScore, Math.floor(rawScore / bundle) * bundle);
    return { id: bot.id, name: bot.name, score, isUser: false, tie: bot.tieBreaker, profile: bot.profile };
  });

  const user: RankingEntry = {
    id: 'user',
    name: userName || '정리새싹',
    score: league.userScore,
    isUser: true,
    tie: league.userScoreReachedAt / 10_000_000_000_000,
  };

  return [...bots, user].sort((a, b) => b.score - a.score || a.tie - b.tie || a.id.localeCompare(b.id));
}

/**
 * Uses the exact same independent bot simulation as the solo league, then
 * swaps one bot slot for every real family player. With two family members the
 * board is therefore always 2 people + 48 bots = 50 competitors.
 */
export function calcFamilyRanking(
  league: LeagueState,
  members: FamilyRankingMember[],
  currentUserId: string | null,
  now = Date.now(),
): RankingEntry[] {
  const safeMembers = members.slice(0, 2);
  if (safeMembers.length === 0) return calcRanking(league, now);

  const botSlots = Math.max(0, LEAGUE_SIZE - safeMembers.length);
  const includedBotIds = new Set(league.bots.slice(0, botSlots).map((bot) => bot.id));
  const bots = calcRanking({ ...league, userScore: 0 }, now)
    .filter((entry) => !entry.isUser && includedBotIds.has(entry.id));
  const people: RankingEntry[] = safeMembers.map((member) => ({
    id: `family_${member.userId}`,
    name: member.nickname || '가족 참가자',
    score: Math.max(0, Math.floor(member.score)),
    isUser: member.userId === currentUserId,
    isFamily: true,
    familyRole: member.role,
    tie: member.scoreReachedAt / 10_000_000_000_000,
  }));

  return [...bots, ...people]
    .sort((a, b) => b.score - a.score || a.tie - b.tie || a.id.localeCompare(b.id));
}

export function getUserRank(ranking: RankingEntry[]) {
  const index = ranking.findIndex((entry) => entry.isUser);
  return index < 0 ? LEAGUE_SIZE : index + 1;
}

export function getRemainingMs(league: LeagueState, now = Date.now()) {
  return Math.max(0, league.seasonEndTime - now);
}

export function formatRemaining(ms: number) {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}시간 ${minutes}분`;
}

export function addLeagueStars(league: LeagueState, levelId: number, stars: number, now = Date.now()) {
  const previous = league.seasonLevelStars[levelId] ?? 0;
  const nextBest = Math.max(previous, stars);
  const added = Math.max(0, nextBest - previous);
  if (added === 0) return { league, added: 0 };
  return {
    added,
    league: {
      ...league,
      userScore: league.userScore + added,
      userScoreReachedAt: now,
      seasonLevelStars: { ...league.seasonLevelStars, [levelId]: nextBest },
    },
  };
}

export function clearPendingResult(league: LeagueState): LeagueState {
  return { ...league, pendingResult: null };
}

export function ensureLeague(league: LeagueState | null, now = Date.now(), playerSkill = 0.5): LeagueState {
  if (!league) return createLeague(TIERS[0].id, now, playerSkill);
  if (now < league.seasonEndTime) return league;
  if (league.lastProcessedSeasonId === league.seasonId) {
    return createLeague(league.tierId, now, playerSkill);
  }

  const finalRanking = calcRanking(league, league.seasonEndTime);
  const finalRank = getUserRank(finalRanking);
  const promoted = finalRank <= PROMOTION_TOP && league.tierId !== 'challenger';
  const newTierId = promoted ? nextTierId(league.tierId) : league.tierId;
  const highestTierId = tierIndex(newTierId) > tierIndex(league.highestTierId) ? newTierId : league.highestTierId;
  const wasChallenger = league.tierId === 'challenger';

  const fresh = createLeague(newTierId, now, playerSkill);
  return {
    ...fresh,
    lastProcessedSeasonId: league.seasonId,
    pendingResult: {
      seasonId: league.seasonId,
      finalRank,
      promoted,
      oldTierId: league.tierId,
      newTierId,
    },
    highestTierId,
    challengerBestRank: wasChallenger
      ? Math.min(league.challengerBestRank ?? 999, finalRank)
      : league.challengerBestRank,
    challengerWins: league.challengerWins + (wasChallenger && finalRank === 1 ? 1 : 0),
    challengerSeasons: league.challengerSeasons + (wasChallenger ? 1 : 0),
  };
}
