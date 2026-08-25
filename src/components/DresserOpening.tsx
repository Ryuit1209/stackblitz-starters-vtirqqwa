import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { DrawerShapeId, DrawerThemeId, LevelDef } from '@/types/game';

interface Props {
  level: LevelDef;
  onFinished: () => void;
}

const SHAPE_SCENE: Record<DrawerShapeId, { width: number; drawerCount: number; drawerHeight: number; topY: number }> = {
  classic: { width: 292, drawerCount: 4, drawerHeight: 38, topY: 67 },
  wide: { width: 332, drawerCount: 3, drawerHeight: 46, topY: 72 },
  compact: { width: 256, drawerCount: 4, drawerHeight: 39, topY: 66 },
  tall: { width: 238, drawerCount: 5, drawerHeight: 32, topY: 61 },
  vanity: { width: 338, drawerCount: 3, drawerHeight: 39, topY: 78 },
  deep: { width: 302, drawerCount: 4, drawerHeight: 43, topY: 62 },
  panorama: { width: 346, drawerCount: 4, drawerHeight: 38, topY: 67 },
};

const THEME: Record<DrawerThemeId, { frameA: string; frameB: string; frontA: string; frontB: string; inside: string; accent: string }> = {
  walnut: { frameA: '#7A4937', frameB: '#4D2C22', frontA: '#F5EEE4', frontB: '#E8DED0', inside: '#B99873', accent: '#4F2D23' },
  oak: { frameA: '#A66F45', frameB: '#71482F', frontA: '#F4E5CF', frontB: '#E6CCAA', inside: '#CFAE80', accent: '#6D4630' },
  cream: { frameA: '#D8C6AE', frameB: '#AA8F73', frontA: '#FFF9EF', frontB: '#EDE2D4', inside: '#C6AC8A', accent: '#806B58' },
  sage: { frameA: '#7E8D72', frameB: '#52624D', frontA: '#F1F2E8', frontB: '#D9DECE', inside: '#AAB49A', accent: '#52614B' },
  rose: { frameA: '#A87972', frameB: '#76534E', frontA: '#F8ECE8', frontB: '#E7D3CF', inside: '#C6A39A', accent: '#71504A' },
  charcoal: { frameA: '#5E5B58', frameB: '#343230', frontA: '#E9E6E1', frontB: '#CFC9C1', inside: '#8F8980', accent: '#34312F' },
};

function shapeCaption(shape: DrawerShapeId) {
  const copy: Record<DrawerShapeId, string> = {
    classic: '기본 서랍을 열어볼게요',
    wide: '넓은 서랍을 열어볼게요',
    compact: '촘촘한 서랍을 열어볼게요',
    tall: '세로형 서랍을 열어볼게요',
    vanity: '화장대 서랍을 열어볼게요',
    deep: '깊은 서랍을 열어볼게요',
    panorama: '큰 정리함을 열어볼게요',
  };
  return copy[shape];
}

export default function DresserOpening({ level, onFinished }: Props) {
  const shape = level.drawerShape ?? 'classic';
  const themeId = level.drawerTheme ?? 'walnut';
  const scene = SHAPE_SCENE[shape];
  const colors = THEME[themeId];
  const activeDrawer = 1 + ((level.id - 1 + scene.drawerCount) % scene.drawerCount);
  const onFinishedRef = useRef(onFinished);
  const completedLevelRef = useRef<number | null>(null);

  // Parent game timers can render every 200ms. Keep the latest callback in a ref
  // so those renders never restart this opening scene's completion timer.
  onFinishedRef.current = onFinished;

  const finish = useCallback(() => {
    if (completedLevelRef.current === level.id) return;
    completedLevelRef.current = level.id;
    onFinishedRef.current();
  }, [level.id]);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(finish, reduced ? 260 : 1450);
    return () => window.clearTimeout(timer);
  }, [finish]);

  const geometry = useMemo(() => {
    const x = 210 - scene.width / 2;
    const frameTop = scene.topY - 11;
    const gap = 4;
    const bodyHeight = scene.drawerCount * scene.drawerHeight + (scene.drawerCount - 1) * gap + 16;
    const bottom = frameTop + bodyHeight;
    return { x, frameTop, gap, bodyHeight, bottom };
  }, [scene]);

  return (
    <div className={`dresser-opening dresser-opening--${themeId}`} aria-label="서랍을 여는 중">
      <button type="button" className="dresser-opening__skip" onClick={finish}>바로 열기</button>
      <div className="dresser-opening__caption" aria-live="polite">{shapeCaption(shape)}</div>
      <svg className="dresser-opening__svg" viewBox="0 0 420 320" role="img" aria-label={`${scene.drawerCount}칸 서랍장`}>
        <defs>
          <linearGradient id={`wood-${level.id}`} x1="0" x2="1">
            <stop offset="0" stopColor={colors.frameB} />
            <stop offset=".5" stopColor={colors.frameA} />
            <stop offset="1" stopColor={colors.frameB} />
          </linearGradient>
          <linearGradient id={`front-${level.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={colors.frontA} />
            <stop offset="1" stopColor={colors.frontB} />
          </linearGradient>
          <linearGradient id={`inside-${level.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={colors.inside} />
            <stop offset="1" stopColor={colors.accent} />
          </linearGradient>
          <filter id={`shadow-${level.id}`} x="-30%" y="-30%" width="160%" height="190%">
            <feDropShadow dx="0" dy="11" stdDeviation="8" floodColor="#2B1A13" floodOpacity=".23" />
          </filter>
        </defs>

        <g className="dresser-opening__cabinet" filter={`url(#shadow-${level.id})`}>
          <path
            d={`M${geometry.x + 10} ${geometry.frameTop}H${geometry.x + scene.width - 10}L${geometry.x + scene.width} ${geometry.frameTop + 10}H${geometry.x}Z`}
            fill={`url(#wood-${level.id})`}
          />
          <rect
            x={geometry.x}
            y={geometry.frameTop + 9}
            width={scene.width}
            height={geometry.bodyHeight}
            rx={shape === 'compact' ? 8 : 3}
            fill={`url(#wood-${level.id})`}
          />
          <rect
            x={geometry.x + 7}
            y={geometry.frameTop + 16}
            width={scene.width - 14}
            height={geometry.bodyHeight - 13}
            fill={colors.accent}
            opacity=".28"
          />

          {Array.from({ length: scene.drawerCount }, (_, index) => {
            const y = scene.topY + index * (scene.drawerHeight + geometry.gap);
            const active = index + 1 === activeDrawer;
            const drawerX = geometry.x + 8;
            const drawerW = scene.width - 16;
            return (
              <g
                key={index}
                className={active ? 'dresser-opening__drawer dresser-opening__drawer--active' : 'dresser-opening__drawer'}
                style={{ transformOrigin: `210px ${y + scene.drawerHeight / 2}px` }}
              >
                {active && (
                  <>
                    <path
                      d={`M${drawerX + 8} ${y + 7}H${drawerX + drawerW - 8}L${drawerX + drawerW - 22} ${y - 12}H${drawerX + 22}Z`}
                      fill={`url(#inside-${level.id})`}
                      stroke={colors.accent}
                      strokeWidth="2"
                    />
                    <path
                      d={`M${drawerX + 5} ${y + 8}H${drawerX + drawerW - 5}L${drawerX + drawerW - 18} ${y + scene.drawerHeight + 25}H${drawerX + 18}Z`}
                      fill={colors.inside}
                      opacity=".88"
                    />
                  </>
                )}
                <rect
                  x={drawerX}
                  y={y}
                  width={drawerW}
                  height={scene.drawerHeight}
                  rx={shape === 'compact' ? 5 : 2}
                  fill={`url(#front-${level.id})`}
                  stroke={colors.accent}
                  strokeWidth="2.4"
                />
                <rect x={drawerX + 3} y={y + 3} width={drawerW - 6} height="2" fill="#fff" opacity=".62" />
                {shape === 'vanity' && (
                  <rect x={210 - 24} y={y + scene.drawerHeight - 9} width="48" height="3.5" rx="2" fill={colors.accent} opacity=".55" />
                )}
              </g>
            );
          })}

          <path
            d={`M${geometry.x + 7} ${geometry.bottom + 8}h9l-4 34h-6zM${geometry.x + scene.width - 16} ${geometry.bottom + 8}h9l2 34h-6z`}
            fill={`url(#wood-${level.id})`}
          />
          {scene.width > 280 && (
            <path d={`M206 ${geometry.bottom + 8}h8l-1 18h-6z`} fill={`url(#wood-${level.id})`} />
          )}
        </g>
      </svg>
      <div className="dresser-opening__zoom-glow" />
    </div>
  );
}
