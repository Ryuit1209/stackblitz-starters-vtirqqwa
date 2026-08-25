import { useCallback, useEffect, useMemo, useState } from 'react';
import { LEVELS, MAX_LEVEL_ID } from '@/data/levels';
import { SKILL_REWARD_INTERVAL } from '@/game/balance';
import { usePersist } from '@/game/usePersist';
import { useFamilyLeague } from '@/game/useFamilyLeague';
import { estimatePlayerSkill } from '@/game/persist';
import { calcRanking, ensureLeague, getUserRank } from '@/game/league';
import type { LevelDef, RankChangeInfo, SkillKey } from '@/types/game';
import HomeScreen from '@/components/HomeScreen';
import LevelSelect from '@/components/LevelSelect';
import Settings from '@/components/Settings';
import GameScreen from '@/components/GameScreen';
import TutorialScreen from '@/components/TutorialScreen';
import LeagueScreen from '@/components/LeagueScreen';
import NicknameScreen from '@/components/NicknameScreen';

type Screen = 'nickname' | 'home' | 'levels' | 'settings' | 'game' | 'tutorial' | 'league';

export default function App() {
  const persist = usePersist();
  const familyLeague = useFamilyLeague(persist.state.playerNickname);
  const [screen, setScreen] = useState<Screen>(() => {
    if (!persist.state.nicknameChosen) return 'nickname';
    return persist.state.tutorialCompleted ? 'home' : 'tutorial';
  });
  const [levelId, setLevelId] = useState(() => persist.state.lastPlayedLevel);
  const [rankInfo, setRankInfo] = useState<RankChangeInfo | null>(null);

  useEffect(() => {
    persist.ensureLeagueState(Date.now());
  }, [persist.ensureLeagueState]);

  const level: LevelDef = useMemo(() => LEVELS[levelId - 1] ?? LEVELS[0], [levelId]);
  const hasNext = levelId < MAX_LEVEL_ID;
  const skillRewardDue = level.id % SKILL_REWARD_INTERVAL === 0
    && !persist.state.skillRewardedLevels.includes(level.id);

  const startLevel = useCallback((id: number) => {
    const requested = Math.max(1, Math.min(MAX_LEVEL_ID, Math.floor(id)));
    const safe = Math.min(requested, persist.state.highestUnlockedLevel);
    setLevelId(safe);
    persist.setLastPlayed(safe);
    setRankInfo(null);
    setScreen('game');
  }, [persist.state.highestUnlockedLevel, persist.setLastPlayed]);

  const handleContinue = useCallback(() => {
    startLevel(Math.min(persist.state.lastPlayedLevel, persist.state.highestUnlockedLevel));
  }, [persist.state.lastPlayedLevel, persist.state.highestUnlockedLevel, startLevel]);

  const handleNicknameComplete = useCallback((nickname: string) => {
    if (!persist.completeNicknameSetup(nickname)) return;
    setScreen(persist.state.tutorialCompleted ? 'home' : 'tutorial');
  }, [persist.completeNicknameSetup, persist.state.tutorialCompleted]);

  const handleTutorialComplete = useCallback(() => {
    persist.update({ tutorialCompleted: true });
    persist.setLastPlayed(1);
    persist.ensureLeagueState(Date.now());
    setLevelId(1);
    setRankInfo(null);
    setScreen('game');
  }, [persist.update, persist.setLastPlayed, persist.ensureLeagueState]);

  const handleTutorialSkip = useCallback(() => {
    persist.update({ tutorialCompleted: true });
    persist.ensureLeagueState(Date.now());
    setScreen('home');
  }, [persist.update, persist.ensureLeagueState]);

  const handleCleared = useCallback((stars: number) => {
    persist.markLevelCleared(level.id, stars);

    const now = Date.now();
    const leagueBefore = ensureLeague(
      persist.state.league,
      now,
      estimatePlayerSkill(persist.state.bestStars),
    );
    const rankingBefore = calcRanking(leagueBefore, now, persist.state.playerNickname);
    const prevRank = getUserRank(rankingBefore);
    const prevScore = leagueBefore.userScore;

    const result = persist.addStarsToLeague(level.id, stars, now);
    void familyLeague.submitStars(level.id, stars);
    const rankingAfter = calcRanking(result.league, now, persist.state.playerNickname);
    const newRank = getUserRank(rankingAfter);
    const passedBots = newRank < prevRank
      ? rankingBefore
          .slice(newRank - 1, prevRank - 1)
          .filter((entry) => !entry.isUser)
          .reverse()
          .map(({ id, name, score, isUser }) => ({ id, name, score, isUser }))
      : [];

    setRankInfo({
      prevRank,
      newRank,
      prevScore,
      newScore: result.league.userScore,
      addedStars: result.added,
      userName: persist.state.playerNickname,
      passedBots,
    });
  }, [level.id, persist.state.league, persist.state.bestStars, persist.state.playerNickname, persist.markLevelCleared, persist.addStarsToLeague, familyLeague.submitStars]);

  const handleNext = useCallback(() => {
    if (levelId < MAX_LEVEL_ID) {
      const next = levelId + 1;
      setLevelId(next);
      persist.setLastPlayed(next);
      setRankInfo(null);
      setScreen('game');
    }
  }, [levelId, persist.setLastPlayed]);

  const handleSkillReward = useCallback((skill: SkillKey) => {
    persist.claimSkillReward(level.id, skill);
  }, [persist.claimSkillReward, level.id]);

  const openLeague = useCallback(() => {
    persist.ensureLeagueState(Date.now());
    setScreen('league');
  }, [persist.ensureLeagueState]);

  const resetProgress = useCallback(() => {
    if (!window.confirm('튜토리얼, 스테이지, 별, 스킬, 리그 진행도를 모두 초기화할까요?')) return;
    persist.resetAll();
    setLevelId(1);
    setRankInfo(null);
    setScreen('nickname');
  }, [persist.resetAll]);

  if (screen === 'nickname') {
    return (
      <NicknameScreen
        initialNickname={persist.state.playerNickname}
        onComplete={handleNicknameComplete}
      />
    );
  }

  if (screen === 'tutorial') {
    return <TutorialScreen onComplete={handleTutorialComplete} onSkip={handleTutorialSkip} />;
  }

  if (screen === 'home') {
    return (
      <HomeScreen
        onContinue={handleContinue}
        onLevelSelect={() => setScreen('levels')}
        onSettings={() => setScreen('settings')}
        onLeague={openLeague}
        lastPlayed={Math.min(persist.state.lastPlayedLevel, persist.state.highestUnlockedLevel)}
      />
    );
  }

  if (screen === 'levels') {
    return (
      <LevelSelect
        highestUnlocked={persist.state.highestUnlockedLevel}
        cleared={persist.state.clearedLevels}
        bestStars={persist.state.bestStars}
        onSelect={startLevel}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <Settings
        settings={persist.state.settings}
        playerNickname={persist.state.playerNickname}
        onNicknameChange={persist.setPlayerNickname}
        onToggleSound={() => persist.updateSettings({ sound: !persist.state.settings.sound })}
        onToggleHaptics={() => persist.updateSettings({ haptics: !persist.state.settings.haptics })}
        onReplayTutorial={() => {
          persist.resetTutorial();
          setScreen('tutorial');
        }}
        onResetProgress={resetProgress}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'league') {
    return (
      <LeagueScreen
        league={persist.state.league}
        playerNickname={persist.state.playerNickname}
        familyConfigured={familyLeague.configured}
        familyRoom={familyLeague.room}
        familyUserId={familyLeague.userId}
        familyStatus={familyLeague.status}
        familyError={familyLeague.error}
        onCreateFamily={() => {
          const base = ensureLeague(
            persist.state.league,
            Date.now(),
            estimatePlayerSkill(persist.state.bestStars),
          );
          return familyLeague.createRoom(base);
        }}
        onJoinFamily={familyLeague.joinRoom}
        onRefreshFamily={familyLeague.refresh}
        onLeaveFamily={familyLeague.leaveRoom}
        onBack={() => setScreen('home')}
        onDismissResult={persist.dismissSeasonResult}
      />
    );
  }

  return (
    <GameScreen
      level={level}
      soundEnabled={persist.state.settings.sound}
      hapticsEnabled={persist.state.settings.haptics}
      hasNext={hasNext}
      rankInfo={rankInfo}
      skillInventory={persist.state.skillInventory}
      skillRewardDue={skillRewardDue}
      onSkillSpent={persist.spendSkill}
      onChooseSkillReward={handleSkillReward}
      onHome={() => setScreen('home')}
      onNext={handleNext}
      onReplaySignal={() => setRankInfo(null)}
      onCleared={handleCleared}
      miniTutorials={persist.state.miniTutorials}
      onMiniTutorialSeen={persist.markMiniTutorialSeen}
    />
  );
}
