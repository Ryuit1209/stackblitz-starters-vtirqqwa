import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Bot, Star, Trophy } from 'lucide-react';
import type { RankChangeInfo } from '@/types/game';

interface Props {
  info: RankChangeInfo;
  perfect?: boolean;
}

export default function RankChangeOverlay({ info, perfect = false }: Props) {
  const climbed = info.newRank < info.prevRank;
  const totalSteps = Math.max(0, info.prevRank - info.newRank);
  const [step, setStep] = useState(0);

  const interval = useMemo(() => {
    if (totalSteps <= 0) return 0;
    return Math.max(90, Math.min(240, Math.floor(2200 / totalSteps)));
  }, [totalSteps]);

  useEffect(() => {
    setStep(0);
    if (!climbed) return;
    const start = window.setTimeout(() => {
      let current = 0;
      const timer = window.setInterval(() => {
        current += 1;
        setStep(Math.min(totalSteps, current));
        if (current >= totalSteps) window.clearInterval(timer);
      }, interval);
    }, 420);
    return () => window.clearTimeout(start);
  }, [climbed, totalSteps, interval, info.prevRank, info.newRank]);

  const shownRank = Math.max(info.newRank, info.prevRank - step);
  const passed = step > 0 ? info.passedBots[Math.min(step - 1, info.passedBots.length - 1)] : info.passedBots[0];

  return (
    <div className={`rank-race-card ${perfect ? 'rank-race-card--perfect' : ''}`}>
      <div className="rank-race-card__header">
        <span><Trophy size={17} /> 리그 LIVE</span>
        {perfect && <em>⭐⭐⭐ PERFECT</em>}
      </div>

      <div className="rank-race-score">
        <span><Star size={15} fill="currentColor" /> {info.prevScore}</span>
        <strong>→</strong>
        <span className="rank-score-pop">{info.newScore}</span>
        {info.addedStars > 0 && <b>+{info.addedStars}</b>}
      </div>

      {climbed ? (
        <div className="rank-race-stage">
          <div key={`bot-${step}`} className={`rank-race-row rank-race-row--bot ${step > 0 ? 'rank-race-row--passed' : ''}`}>
            <span className="rank-race-rank">{Math.min(50, shownRank + 1)}</span>
            <span className="rank-race-avatar"><Bot size={16} /></span>
            <strong>{passed?.name ?? 'AI 도전자'}</strong>
            <small>{passed ? `⭐ ${passed.score}` : 'AI'}</small>
          </div>
          <div key={`user-${step}`} className={`rank-race-row rank-race-row--user ${step > 0 ? 'rank-race-row--rising' : ''}`}>
            <span key={shownRank} className="rank-race-rank rank-race-rank--tick">{shownRank}</span>
            <span className="rank-race-avatar rank-race-avatar--user">나</span>
            <strong>{info.userName}</strong>
            <small>⭐ {info.newScore}</small>
          </div>
          <div className="rank-race-progress">
            <span style={{ width: `${totalSteps === 0 ? 100 : (step / totalSteps) * 100}%` }} />
          </div>
          <p>{step < totalSteps ? `${info.prevRank - step}위 → ${shownRank}위, 계속 추월 중!` : `${info.prevRank}위 → ${info.newRank}위! ${totalSteps}명 추월했어요.`}</p>
        </div>
      ) : (
        <div className="rank-hold">
          <strong>{info.newRank}위</strong>
          <span>{info.addedStars > 0 ? '점수는 올랐지만 순위는 유지했어요.' : '이번 스테이지에서는 시즌 최고 별이 늘지 않았어요.'}</span>
        </div>
      )}

      {info.newRank <= 10 && info.prevRank > 10 && (
        <div className="promotion-badge"><ArrowUp size={15} /> 승급권 진입!</div>
      )}
    </div>
  );
}
