import type { ReactNode } from 'react';
import { ArrowLeftRight, Clock3, Home, Lightbulb, RotateCcw, Star } from 'lucide-react';
import type { SkillInventory, StageArchetype } from '@/types/game';
import { formatStageTime } from '@/game/starRating';

interface Props {
  levelId: number;
  levelName: string;
  difficulty: number;
  focus?: string;
  archetype?: StageArchetype;
  skills: SkillInventory;
  canUndo: boolean;
  currentStars: number;
  elapsedMs: number;
  nextDropInMs: number | null;
  threeStarMs?: number;
  twoStarMs?: number;
  timeRewindPulse: number;
  onHome: () => void;
  onUndo: () => void;
  onHint: () => void;
  onSwap: () => void;
}

function SkillButton({ icon, label, count, disabled, onClick }: { icon: ReactNode; label: string; count: number; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="skill-button" onClick={onClick} disabled={disabled} aria-label={`${label} ${count}회 남음`}>
      {icon}
      <span>{label}</span>
      <b>{count}</b>
    </button>
  );
}

function archetypeLabel(value?: StageArchetype) {
  const labels: Record<StageArchetype, string> = {
    learn: '새 감각',
    practice: '연습',
    flow: '흐름',
    precision: '정밀',
    challenge: '도전',
    breather: '숨 고르기',
  };
  return value ? labels[value] : null;
}

export default function GameHUD({
  levelId,
  levelName,
  difficulty,
  focus,
  archetype,
  skills,
  canUndo,
  currentStars,
  elapsedMs,
  nextDropInMs,
  threeStarMs = 60_000,
  twoStarMs = 90_000,
  timeRewindPulse,
  onHome,
  onUndo,
  onHint,
  onSwap,
}: Props) {
  const stageLabel = archetypeLabel(archetype);
  const segmentStart = currentStars === 3 ? 0 : currentStars === 2 ? threeStarMs : twoStarMs;
  const segmentEnd = currentStars === 3 ? threeStarMs : currentStars === 2 ? twoStarMs : twoStarMs;
  const timeGauge = currentStars <= 1
    ? 0
    : Math.max(0, Math.min(100, ((segmentEnd - elapsedMs) / Math.max(1, segmentEnd - segmentStart)) * 100));
  return (
    <>
      <header className="game-topbar">
        <button className="icon-button" type="button" onClick={onHome} aria-label="홈으로">
          <Home size={20} />
        </button>
        <div className="game-title">
          <strong>Level {levelId}</strong>
          <span>{levelName}</span>
        </div>
        <span className="difficulty-chip" aria-label={`난이도 ${difficulty}/10`}>
          난이도 {difficulty}<small>/10</small>
        </span>
      </header>

      <section className="star-timer-bar" aria-label={`현재 ${currentStars}별, 플레이 시간 ${formatStageTime(elapsedMs)}`}>
        <div className="star-timer-bar__stars" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <Star key={n} size={21} className={n <= currentStars ? 'star-clock__on' : 'star-clock__off'} fill={n <= currentStars ? 'currentColor' : 'none'} />
          ))}
        </div>
        <div className="star-timer-bar__time"><Clock3 size={15} /><strong>{formatStageTime(elapsedMs)}</strong></div>
        <span className={`star-timer-bar__status ${currentStars === 1 ? 'star-timer-bar__status--safe' : ''}`}>
          {nextDropInMs === null ? '클리어하면 ⭐ 1개' : `${currentStars}별 유지 ${formatStageTime(nextDropInMs)}`}
        </span>
        <div className={`star-timer-progress star-timer-progress--stars-${currentStars}`} aria-hidden="true">
          <span style={{ width: `${timeGauge}%` }} />
          {timeRewindPulse > 0 && <b key={timeRewindPulse}>↶ 15초 되감기!</b>}
        </div>
      </section>

      {(stageLabel || focus) && (
        <div className="mastery-strip" aria-label="이번 스테이지의 연습 포인트">
          {stageLabel && <span className={`mastery-strip__tag mastery-strip__tag--${archetype}`}>{stageLabel}</span>}
          {focus && <p>{focus}</p>}
        </div>
      )}

      <div className="skill-row">
        <SkillButton icon={<RotateCcw size={17} />} label="되돌리기" count={skills.undo} disabled={!canUndo} onClick={onUndo} />
        <SkillButton icon={<Lightbulb size={17} />} label="힌트" count={skills.hint} disabled={skills.hint <= 0} onClick={onHint} />
        <SkillButton icon={<ArrowLeftRight size={17} />} label="스왑" count={skills.swap} disabled={skills.swap <= 0} onClick={onSwap} />
      </div>
    </>
  );
}
