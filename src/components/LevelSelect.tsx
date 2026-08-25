import { useEffect, useMemo, useRef } from 'react';
import { Lock, Star } from 'lucide-react';
import { LEVELS, MAX_LEVEL_ID } from '@/data/levels';

interface Props {
  highestUnlocked: number;
  cleared: number[];
  bestStars: Record<number, number>;
  onSelect: (levelId: number) => void;
  onBack: () => void;
}

const SHAPE_SHORT = {
  classic: '기본',
  wide: '넓음',
  compact: '촘촘',
  tall: '세로',
  vanity: '화장대',
  deep: '깊음',
  panorama: '대형',
} as const;

export default function LevelSelect({ highestUnlocked, cleared, bestStars, onSelect, onBack }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const clearedSet = useMemo(() => new Set(cleared), [cleared]);

  useEffect(() => {
    const target = containerRef.current?.querySelector(`[data-level="${highestUnlocked}"]`);
    target?.scrollIntoView({ block: 'center' });
  }, [highestUnlocked]);

  return (
    <main className="screen-shell level-select-screen">
      <header className="screen-header">
        <button type="button" className="back-button" onClick={onBack}>← 홈</button>
        <div>
          <h1>스테이지 선택</h1>
          <p>난이도는 오르지만 중간중간 숨 고르기 스테이지가 있어요.</p>
        </div>
      </header>
      <div ref={containerRef} className="level-grid-scroll">
        <div className="level-grid">
          {Array.from({ length: MAX_LEVEL_ID }, (_, i) => i + 1).map((id) => {
            const locked = id > highestUnlocked;
            const stars = bestStars[id] ?? 0;
            const done = clearedSet.has(id);
            const level = LEVELS[id - 1];
            const shape = level.drawerShape ?? 'classic';
            return (
              <button
                key={id}
                data-level={id}
                type="button"
                title={locked ? `Level ${id} 잠김` : `${level.nameKo} · 난이도 ${level.difficulty}/10`}
                className={`level-card level-card--${level.stageArchetype ?? 'practice'} ${locked ? 'level-card--locked' : ''} ${id === highestUnlocked ? 'level-card--current' : ''}`}
                disabled={locked}
                onClick={() => !locked && onSelect(id)}
              >
                <div className="level-card__number">{locked ? <Lock size={18} /> : id}</div>
                {!locked && (
                  <div className="level-card__meta">
                    <span>{SHAPE_SHORT[shape]}</span>
                    <span>D{level.difficulty}</span>
                  </div>
                )}
                <div className="level-card__status">
                  {locked ? '잠김' : done ? (
                    <span className="level-stars">
                      {[1, 2, 3].map((n) => <Star key={n} size={12} fill={n <= stars ? 'currentColor' : 'none'} />)}
                    </span>
                  ) : id === highestUnlocked ? 'PLAY' : '열림'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
