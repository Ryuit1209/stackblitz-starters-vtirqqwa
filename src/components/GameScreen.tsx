import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ItemTypeId, LevelDef, RankChangeInfo, SkillInventory, SkillKey } from '@/types/game';
import { ITEM_TYPE_ORDER, ITEM_TYPES } from '@/data/itemTypes';
import { useGameSession } from '@/game/useGameSession';
import DresserOpening from '@/components/DresserOpening';
import GameBoard from '@/components/GameBoard';
import GameHUD from '@/components/GameHUD';
import { StorageTray } from '@/components/StorageTray';
import GameOverModal from '@/components/GameOverModal';
import WinModal from '@/components/WinModal';
import StageFeatureIntro, { type StageFeatureIntroDef } from '@/components/StageFeatureIntro';
import PowerUpToast from '@/components/PowerUpToast';

interface Props {
  level: LevelDef;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  hasNext: boolean;
  rankInfo: RankChangeInfo | null;
  skillInventory: SkillInventory;
  skillRewardDue: boolean;
  onSkillSpent: (skill: SkillKey) => void;
  onChooseSkillReward: (skill: SkillKey) => void;
  onHome: () => void;
  onNext: () => void;
  onReplaySignal: () => void;
  onCleared: (stars: number) => void;
  miniTutorials: Record<string, boolean>;
  onMiniTutorialSeen: (key: string) => void;
}

function newItemForLevel(levelId: number): ItemTypeId | null {
  if (levelId < 31 || (levelId - 1) % 30 !== 0) return null;
  const index = Math.floor((levelId - 1) / 30) + 2;
  return ITEM_TYPE_ORDER[index] ?? null;
}

function stageIntros(level: LevelDef): StageFeatureIntroDef[] {
  const intros: StageFeatureIntroDef[] = [];
  if (level.id === 4) {
    intros.push({
      key: 'feature:drawer-power',
      title: '서랍 속 깜짝 스킬',
      body: '반짝이는 마크가 붙은 물건을 집으면 시간 되감기·엑스레이·정리 자석·보관함 확장 중 하나가 바로 발동해요.',
      detail: '그 물건도 원래 종류 그대로 보관함에 들어가므로 3개 매칭 규칙은 변하지 않아요.',
      kind: 'power',
    });
  }
  const newItem = newItemForLevel(level.id);
  if (newItem) {
    intros.push({
      key: `feature:item:${newItem}`,
      title: `새로운 물건 · ${ITEM_TYPES[newItem].nameKo}`,
      body: '새 실루엣이 서랍에 추가됐어요. 처음 판에서는 모양을 익힐 수 있게 조금 더 읽기 쉽게 배치돼요.',
      detail: '앞으로도 같은 물건 3개를 모으면 정리됩니다.',
      kind: 'item',
      itemType: newItem,
    });
  }
  if (level.id === 41) {
    intros.push({
      key: 'feature:depth:4',
      title: '4층까지 깊게 쌓여요',
      body: '아래 물건이 완전히 숨지는 않아요. 가장자리로 삐져나온 모양을 보고 다음에 나올 물건을 예상해보세요.',
      detail: '어려움은 커지지만, 판단에 필요한 정보는 화면에 남아 있어요.',
      kind: 'depth',
    });
  }
  if (level.id === 45) {
    intros.push({
      key: 'feature:drawers:2',
      title: '2단 서랍 등장',
      body: '한 번에 하나의 서랍만 열 수 있어요. 위 서랍을 닫고 아래 서랍을 열어 서로 다른 서랍의 물건을 이어 맞춰보세요.',
      detail: '보관함의 물건은 서랍을 바꿔도 그대로 유지됩니다.',
      kind: 'drawers',
    });
  }
  if (level.id === 81) {
    intros.push({
      key: 'feature:depth:5',
      title: '최대 5층 겹침',
      body: '이제 한 더미에 물건이 최대 5개까지 쌓일 수 있어요. 위에서부터 무작정 누르기보다 밑에 보이는 조각을 먼저 읽어보세요.',
      detail: '5층이 최대치이며 그 이상은 쌓이지 않습니다.',
      kind: 'depth',
    });
  }
  if (level.id === 195) {
    intros.push({
      key: 'feature:drawers:3',
      title: '3단 서랍 등장',
      body: '위·가운데·아래 서랍을 오가며 한 조합을 완성해야 하는 판이 등장해요.',
      detail: '서랍 전환 횟수에는 제한이 없어요. 기억과 순서가 핵심입니다.',
      kind: 'drawers',
    });
  }
  return intros;
}

export default function GameScreen({
  level,
  soundEnabled,
  hapticsEnabled,
  hasNext,
  rankInfo,
  skillInventory,
  skillRewardDue,
  onSkillSpent,
  onChooseSkillReward,
  onHome,
  onNext,
  onReplaySignal,
  onCleared,
  miniTutorials,
  onMiniTutorialSeen,
}: Props) {
  const [opening, setOpening] = useState(true);
  const intros = useMemo(() => stageIntros(level), [level]);
  const activeIntro = intros.find((intro) => !miniTutorials[intro.key]) ?? null;

  const miniTutorial = level.id === 2 && !miniTutorials.hint
    ? { key: 'hint', text: '막혔다면 힌트가 지금 고르기 좋은 물건을 반짝여줘요. 사용한 개수는 다음 스테이지에도 돌아오지 않아요.' }
    : level.id === 3 && !miniTutorials.swap
      ? { key: 'swap', text: '스왑은 지금 열린 서랍에서 선택 가능한 두 물건의 자리를 바꿔요. 보유 개수를 실제로 1개 사용합니다.' }
      : null;

  const session = useGameSession({
    level,
    initialSkills: skillInventory,
    soundEnabled,
    hapticsEnabled,
    timerPaused: opening || Boolean(activeIntro) || Boolean(miniTutorial),
    onSkillSpent,
  });
  const { state } = session;
  const reportedRef = useRef(false);

  useEffect(() => {
    setOpening(true);
    reportedRef.current = false;
  }, [level.id]);

  useEffect(() => {
    if (state.phase === 'won' && !reportedRef.current) {
      reportedRef.current = true;
      onCleared(session.earnedStars);
    }
  }, [state.phase, session.earnedStars, onCleared]);

  const replay = useCallback(() => {
    reportedRef.current = false;
    onReplaySignal();
    session.replay();
    setOpening(true);
  }, [onReplaySignal, session]);

  const drawerCount = Math.max(1, level.drawerCount ?? 1);
  const remainingByDrawer = useMemo(
    () => Array.from({ length: drawerCount }, (_, index) => state.drawer.filter((item) => (item.drawerIndex ?? 0) === index).length),
    [drawerCount, state.drawer],
  );

  if (opening) {
    return <DresserOpening level={level} onFinished={() => setOpening(false)} />;
  }

  return (
    <main className="game-screen">
      <GameHUD
        levelId={level.id}
        levelName={level.nameKo}
        difficulty={level.difficulty}
        focus={level.focus}
        archetype={level.stageArchetype}
        skills={state.skills}
        canUndo={session.canUndo}
        currentStars={session.currentStars}
        elapsedMs={session.elapsedMs}
        nextDropInMs={session.nextDropInMs}
        threeStarMs={level.threeStarMs}
        twoStarMs={level.twoStarMs}
        timeRewindPulse={session.timeRewindPulse}
        onHome={onHome}
        onUndo={session.undo}
        onHint={session.useHint}
        onSwap={session.swap}
      />

      <section className="game-play-area">
        <GameBoard
          items={session.activeDrawerItems}
          selectableIds={session.selectableIds}
          hintItemId={state.hintItemId}
          shakeItemId={state.shakeItemId}
          blockerHighlightId={state.blockerHighlightId}
          gridCols={level.gridCols}
          gridRows={level.gridRows}
          drawerShape={level.drawerShape}
          drawerTheme={level.drawerTheme}
          organizer={level.organizer}
          drawerScale={level.drawerScale}
          drawerCount={drawerCount}
          activeDrawerIndex={state.activeDrawerIndex}
          remainingByDrawer={remainingByDrawer}
          xrayActive={session.xrayActive}
          onSwitchDrawer={session.switchDrawer}
          onPick={session.selectItem}
        />

        <StorageTray tray={state.tray} capacity={session.effectiveTrayCapacity} />

        <div className="game-tip">
          {state.blockerHighlightId
            ? '위에 놓인 물건부터 정리해주세요.'
            : session.activeDrawerItems.length === 0 && state.drawer.length > 0
              ? '이 서랍은 비었어요. 다른 서랍을 열어보세요.'
              : state.dangerSeen && state.tray.filter((item) => !item.matching).length >= session.effectiveTrayCapacity - 1
                ? '보관함이 거의 찼어요. 3개 매칭을 노려보세요!'
                : drawerCount > 1
                  ? '다른 서랍의 물건까지 기억하면 훨씬 빠르게 3개를 만들 수 있어요.'
                  : level.difficulty >= 4
                    ? '아래에 삐져나온 물건과 보관함의 쌍을 같이 보면서 다음 수를 골라보세요.'
                    : '같은 물건 3개를 모으면 자동으로 정리돼요.'}
        </div>
      </section>

      {session.powerToast && <PowerUpToast power={session.powerToast} />}

      {activeIntro && state.phase === 'playing' && (
        <StageFeatureIntro intro={activeIntro} onDone={() => onMiniTutorialSeen(activeIntro.key)} />
      )}

      {!activeIntro && miniTutorial && state.phase === 'playing' && (
        <div className="mini-tutorial-scrim" role="dialog" aria-modal="true" aria-label="새 기능 안내">
          <div className="mini-tutorial-toast">
            <p>{miniTutorial.text}</p>
            <button type="button" onClick={() => onMiniTutorialSeen(miniTutorial.key)}>확인</button>
          </div>
        </div>
      )}

      {state.phase === 'lost' && <GameOverModal onRetry={replay} onHome={onHome} />}
      {state.phase === 'won' && (
        <WinModal
          stars={session.earnedStars}
          hasNext={hasNext}
          rankInfo={rankInfo}
          skillRewardDue={skillRewardDue}
          skillInventory={skillInventory}
          onChooseSkillReward={onChooseSkillReward}
          onNext={onNext}
          onReplay={replay}
          onHome={onHome}
        />
      )}
    </main>
  );
}
