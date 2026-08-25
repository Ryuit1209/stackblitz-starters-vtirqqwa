import { useId } from 'react';
import type { TierDef } from '@/game/league';

interface Props {
  tier: TierDef;
  compact?: boolean;
}

const FAMILY_LABELS: Record<string, string> = {
  iron: 'IRON',
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD',
  platinum: 'PLATINUM',
  diamond: 'DIAMOND',
  master: 'MASTER',
  challenger: 'CHALLENGER',
};

function starPath(cx: number, cy: number, outer: number, inner: number) {
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + index * Math.PI / 5;
    return `${index === 0 ? 'M' : 'L'} ${cx + Math.cos(angle) * radius} ${cy + Math.sin(angle) * radius}`;
  }).join(' ') + ' Z';
}

function FamilyMark({ familyKey }: { familyKey: string }) {
  switch (familyKey) {
    case 'iron':
      return (
        <g className="tier-emblem__family-mark">
          <path d="M35 42h34l-6 9H41Zm5 13h24v9H40Zm6 12h12v7H46Z" className="tier-emblem__mark" />
          <path d="M39 47h26" className="tier-emblem__mark-detail" />
        </g>
      );
    case 'silver':
      return (
        <g className="tier-emblem__family-mark">
          <path d="M61 38a18 18 0 1 0 7 29 16 16 0 1 1-7-29Z" className="tier-emblem__mark" />
          <circle cx="66" cy="44" r="2.5" className="tier-emblem__mark" />
          <circle cx="70" cy="51" r="1.7" className="tier-emblem__mark" />
        </g>
      );
    case 'gold':
      return (
        <g className="tier-emblem__family-mark">
          <path d="m34 48 9 7 9-17 9 17 9-7-4 22H38Z" className="tier-emblem__mark" />
          <path d="M39 63h26" className="tier-emblem__mark-detail" />
          <circle cx="52" cy="58" r="3" className="tier-emblem__mark-cut" />
        </g>
      );
    case 'platinum':
      return (
        <g className="tier-emblem__family-mark">
          <path d="m52 35 18 10v20L52 75 34 65V45Z" className="tier-emblem__mark" />
          <path d="m52 42 11 6v13l-11 6-11-6V48Z" className="tier-emblem__mark-cut" />
          <path d="M52 42v25M41 48l22 13M63 48 41 61" className="tier-emblem__mark-detail" />
        </g>
      );
    case 'diamond':
      return (
        <g className="tier-emblem__family-mark">
          <path d="m52 34 20 16-20 25-20-25Z" className="tier-emblem__mark" />
          <path d="m32 50 12-3 8-13 8 13 12 3-20 25Z" className="tier-emblem__mark-detail" />
          <path d="m44 47 8 28 8-28Z" className="tier-emblem__mark-cut" />
        </g>
      );
    case 'master':
      return (
        <g className="tier-emblem__family-mark">
          <path d="M31 66 38 39l14 13 14-13 7 27-21 10Z" className="tier-emblem__mark" />
          <path d="m42 65 10-13 10 13-10 6Z" className="tier-emblem__mark-cut" />
          <path d="M38 65h28" className="tier-emblem__mark-detail" />
        </g>
      );
    case 'challenger':
      return (
        <g className="tier-emblem__family-mark">
          <path d="M53 32c4 12 15 15 15 27 0 11-7 18-16 18S35 70 35 59c0-8 5-14 12-21-1 8 2 12 5 14 4-5 5-11 1-20Z" className="tier-emblem__mark" />
          <path d="M52 51c5 6 7 9 7 14 0 5-3 8-7 8s-7-3-7-8c0-4 3-8 7-14Z" className="tier-emblem__mark-cut" />
        </g>
      );
    default:
      return <path d={starPath(52, 54, 14, 6.4)} className="tier-emblem__mark" />;
  }
}

export default function TierEmblem({ tier, compact = false }: Props) {
  const gradientId = useId().replace(/:/g, '');
  const familyKey = tier.id.split('-')[0] ?? 'iron';
  const familyLabel = FAMILY_LABELS[familyKey] ?? tier.family.toUpperCase();
  const division = tier.division ?? '★';

  return (
    <div
      className={`tier-emblem tier-emblem--${familyKey} ${compact ? 'tier-emblem--compact' : ''}`}
      style={{
        '--emblem-primary': tier.theme.primary,
        '--emblem-accent': tier.theme.accent,
        '--emblem-glow': tier.theme.glow,
      } as React.CSSProperties}
      aria-label={`${tier.name} 티어 엠블럼`}
      title={`${tier.name} 티어`}
    >
      <svg viewBox="0 0 104 116" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={`${gradientId}-metal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--emblem-accent)" />
            <stop offset="0.48" stopColor="var(--emblem-primary)" />
            <stop offset="1" stopColor="var(--emblem-glow)" />
          </linearGradient>
          <linearGradient id={`${gradientId}-face`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".42" />
            <stop offset=".25" stopColor="var(--emblem-accent)" stopOpacity=".88" />
            <stop offset="1" stopColor="var(--emblem-primary)" />
          </linearGradient>
          <filter id={`${gradientId}-shadow`} x="-30%" y="-25%" width="160%" height="175%">
            <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="var(--emblem-glow)" floodOpacity=".45" />
          </filter>
        </defs>

        <path className="tier-emblem__wing" d="M19 33 2 45l15 9L5 69l25 3 5-34Z" />
        <path className="tier-emblem__wing" d="m85 33 17 12-15 9 12 15-25 3-5-34Z" />
        <path
          d="M52 4 91 20 85 73c-2 18-15 31-33 39-18-8-31-21-33-39L13 20Z"
          fill={`url(#${gradientId}-metal)`}
          filter={`url(#${gradientId}-shadow)`}
          className="tier-emblem__shell"
        />
        <path d="M52 13 81 25l-5 45c-2 13-11 23-24 30-13-7-22-17-24-30l-5-45Z" fill={`url(#${gradientId}-face)`} className="tier-emblem__face" />
        <path d="M28 27 52 17l24 10-2 11-22-8-22 8Z" className="tier-emblem__shine" />
        <circle cx="52" cy="55" r="20" className="tier-emblem__medallion" />
        {familyKey === 'bronze'
          ? <path d={starPath(52, 54, 14, 6.4)} className="tier-emblem__star" />
          : <FamilyMark familyKey={familyKey} />}
        <path d="M35 79h34l-4 12H39Z" className="tier-emblem__ribbon" />
        <text x="52" y="89" textAnchor="middle" className="tier-emblem__division">{division}</text>
      </svg>
      <span className="tier-emblem__family"><b>{tier.name}</b><small>{familyLabel}</small></span>
    </div>
  );
}
