import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, SkipForward } from 'lucide-react';
import type { LevelDef } from '@/types/game';
import { useGameSession } from '@/game/useGameSession';
import GameBoard from '@/components/GameBoard';
import { StorageTray } from '@/components/StorageTray';
import DresserOpening from '@/components/DresserOpening';
import { INITIAL_SKILL_INVENTORY } from '@/game/balance';

interface Props {
  onComplete: () => void;
  onSkip: () => void;
}

const TUTORIAL_LEVEL: LevelDef = {
  id: 0,
  nameKo: '튜토리얼',
  gridCols: 4,
  gridRows: 2,
  trayCapacity: 5,
  difficulty: 0,
  items: [
    { id: 'm1', type: 'mug', x: .1, y: .12, w: .84, h: .84, layer: 1, rotation: -8, pile: 0 },
    { id: 'm2', type: 'mug', x: 1.1, y: .12, w: .84, h: .84, layer: 1, rotation: 6, pile: 1 },
    { id: 'm3', type: 'mug', x: 2.1, y: .12, w: .84, h: .84, layer: 1, rotation: -2, pile: 2 },
    // Same logical stack position = correctly blocked. The key is shifted only visually,
    // so a real yellow edge remains tappable beside the glasses.
    { id: 'hidden-key', type: 'key', x: 1.08, y: 1.02, w: .84, h: .84, layer: 0, rotation: 24, pile: 4, visualOffsetX: .44, visualOffsetY: .07 },
    { id: 'blocker-glasses', type: 'glasses', x: 1.08, y: 1.02, w: .84, h: .84, layer: 2, rotation: -5, pile: 4 },
  ],
};

const COPY = [
  '물건을 눌러 보관함으로 옮겨보세요.',
  '좋아요! 같은 물건을 하나 더 골라보세요.',
  '이제 세 번째 컵을 눌러 3개를 맞춰보세요.',
  '아래에 살짝 보이는 열쇠를 눌러보세요.',
  '가려져 있네요. 위에 있는 안경부터 정리해주세요.',
  '이제 드러난 열쇠를 눌러보세요.',
  '실수했다고 생각하고, 되돌리기를 눌러보세요.',
  '좋아요! 열쇠를 다시 눌러보세요.',
];

export default function TutorialScreen({ onComplete, onSkip }: Props) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [opening, setOpening] = useState(true);
  const session = useGameSession({
    level: TUTORIAL_LEVEL,
    initialSkills: INITIAL_SKILL_INVENTORY,
    soundEnabled: true,
    hapticsEnabled: true,
    timerPaused: opening,
    onSkillSpent: () => {},
  });

  const targetId = useMemo(() => {
    if (step === 0) return 'm1';
    if (step === 1) return 'm2';
    if (step === 2) return 'm3';
    if (step === 3) return 'hidden-key';
    if (step === 4) return 'blocker-glasses';
    if (step === 5) return 'hidden-key';
    if (step === 7) return 'hidden-key';
    return null;
  }, [step]);

  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(onComplete, 850);
    return () => window.clearTimeout(id);
  }, [done, onComplete]);

  const advance = () => window.setTimeout(() => setStep((value) => Math.min(7, value + 1)), 380);

  const handlePick = (item: Parameters<typeof session.selectItem>[0]) => {
    if (step === 3 && item.id === 'hidden-key') {
      session.selectItem(item); // intentionally blocked: shows shake + blocker glow
      advance();
      return;
    }
    if (item.id !== targetId) return;
    session.selectItem(item);
    if (step === 7) {
      window.setTimeout(() => setDone(true), 500);
      return;
    }
    advance();
  };

  const handleUndo = () => {
    if (step !== 6) return;
    session.undo();
    advance();
  };


  if (opening) {
    return <DresserOpening level={{ ...TUTORIAL_LEVEL, id: 1, drawerShape: 'classic', drawerTheme: 'walnut' }} onFinished={() => setOpening(false)} />;
  }

  return (
    <main className="tutorial-screen">
      <header className="tutorial-header">
        <div><span>처음 한 번만</span><strong>정리 연습</strong></div>
        <button type="button" onClick={onSkip}><SkipForward size={17} /> 건너뛰기</button>
      </header>

      <div className="tutorial-content">
        <GameBoard
          items={session.state.drawer}
          selectableIds={session.selectableIds}
          hintItemId={targetId}
          shakeItemId={session.state.shakeItemId}
          blockerHighlightId={session.state.blockerHighlightId}
          gridCols={TUTORIAL_LEVEL.gridCols}
          gridRows={TUTORIAL_LEVEL.gridRows}
          onPick={handlePick}
        />
        <StorageTray tray={session.state.tray} capacity={TUTORIAL_LEVEL.trayCapacity} />

        <div className="tutorial-card pointer-events-none">
          <span className="tutorial-card__step">{Math.min(step + 1, 8)} / 8</span>
          <p>{done ? '완벽해요! 이제 진짜 서랍을 정리해볼까요? ✨' : COPY[step]}</p>
        </div>

        {step === 6 && (
          <button type="button" className="tutorial-undo" onClick={handleUndo} disabled={!session.canUndo}>
            <RotateCcw size={18} /> 되돌리기
          </button>
        )}
      </div>
    </main>
  );
}
