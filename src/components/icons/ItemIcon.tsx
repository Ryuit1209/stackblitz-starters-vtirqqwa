import { useId } from 'react';
import type { ItemTypeId } from '@/types/game';
import { ITEM_TYPES } from '@/data/itemTypes';

interface Props {
  type: ItemTypeId;
  className?: string;
  renderMode?: 'front' | 'depth';
}

export default function ItemIcon({ type, className, renderMode = 'front' }: Props) {
  const c = ITEM_TYPES[type];
  const uid = useId().replace(/:/g, '');
  const bodyGradient = `${uid}-body`;
  const glassGradient = `${uid}-glass`;
  const objectShadow = `${uid}-shadow`;
  const bodyFill = `url(#${bodyGradient})`;
  const common = { vectorEffect: 'non-scaling-stroke' as const };

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGradient} x1="12%" y1="4%" x2="88%" y2="96%">
          <stop offset="0%" stopColor={c.light} />
          <stop offset="38%" stopColor={c.base} />
          <stop offset="100%" stopColor={c.dark} />
        </linearGradient>
        <linearGradient id={glassGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".72" />
          <stop offset="45%" stopColor={c.light} stopOpacity=".25" />
          <stop offset="100%" stopColor={c.dark} stopOpacity=".18" />
        </linearGradient>
        <filter id={objectShadow} x="-30%" y="-30%" width="165%" height="175%" colorInterpolationFilters="sRGB">
          <feDropShadow in="SourceGraphic" dx="0" dy="5" stdDeviation="3" floodColor="#2b1b13" floodOpacity=".28" result="ambientShadow" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.15" result="thickAlpha" />
          <feOffset in="thickAlpha" dx="1.4" dy="3.4" result="depthOffset" />
          <feFlood floodColor={c.dark} floodOpacity=".82" result="depthColor" />
          <feComposite in="depthColor" in2="depthOffset" operator="in" result="depthLayer" />
          <feDropShadow in="SourceGraphic" dx="-1.1" dy="-1.2" stdDeviation=".7" floodColor="#ffffff" floodOpacity=".38" result="rimLight" />
          <feMerge>
            <feMergeNode in="ambientShadow" />
            <feMergeNode in="depthLayer" />
            <feMergeNode in="rimLight" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g
        className={`item-icon__art item-icon__art--${renderMode}`}
        filter={renderMode === 'front' ? `url(#${objectShadow})` : undefined}
      >
      {type === 'sock' && (
        <>
          <path d="M31 8h30v39c0 8 4 13 11 19 8 7 9 19 2 25-8 7-24 4-31-4L27 69c-5-6-7-13-7-22V8z" fill={bodyFill} />
          <path d="M31 8h30v15H31z" fill={c.light} opacity=".8" />
          <path d="M24 58c12 4 25 15 32 28" fill="none" stroke={c.dark} strokeWidth="3" opacity=".35" {...common} />
          <ellipse cx="64" cy="79" rx="9" ry="5" fill={c.light} opacity=".45" />
        </>
      )}
      {type === 'key' && (
        <g transform="rotate(-28 50 50)">
          <circle cx="34" cy="28" r="20" fill={bodyFill} />
          <circle cx="34" cy="28" r="9" fill="#F8E4AE" />
          <rect x="43" y="24" width="12" height="58" rx="5" fill={bodyFill} />
          <path d="M55 58h19v10H55M55 72h13v9H55" fill={c.dark} />
          <path d="M27 15c7-4 15-3 21 2" fill="none" stroke={c.light} strokeWidth="4" strokeLinecap="round" {...common} />
        </g>
      )}
      {type === 'glasses' && (
        <g>
          <ellipse cx="29" cy="55" rx="23" ry="20" fill={`url(#${glassGradient})`} opacity=".48" />
          <ellipse cx="71" cy="55" rx="23" ry="20" fill={`url(#${glassGradient})`} opacity=".48" />
          <ellipse cx="29" cy="55" rx="23" ry="20" fill="none" stroke={c.base} strokeWidth="7" {...common} />
          <ellipse cx="71" cy="55" rx="23" ry="20" fill="none" stroke={c.base} strokeWidth="7" {...common} />
          <path d="M52 52c-2-7-2-7-4 0M8 49 1 37M92 49l7-12" fill="none" stroke={c.dark} strokeWidth="6" strokeLinecap="round" {...common} />
          <path d="M17 43c8-5 18-5 25 0M59 43c8-5 18-5 25 0" fill="none" stroke="#fff" strokeWidth="3" opacity=".55" {...common} />
        </g>
      )}
      {type === 'wallet' && (
        <g transform="rotate(-4 50 50)">
          <path d="M8 27c0-8 6-14 14-14h59c7 0 11 6 11 13v48c0 8-6 13-14 13H20C12 87 8 82 8 74z" fill={bodyFill} />
          <path d="M13 31c19-12 42-12 74-3v13H13z" fill={c.dark} opacity=".28" />
          <path d="M58 42h34v25H58c-8 0-13-5-13-12s5-13 13-13z" fill={c.light} />
          <circle cx="76" cy="55" r="4" fill={c.dark} />
          <path d="M18 77h55" stroke="#fff" strokeOpacity=".2" strokeWidth="3" strokeLinecap="round" {...common} />
        </g>
      )}
      {type === 'mug' && (
        <>
          <path d="M18 27h54v47c0 12-9 20-21 20H39c-12 0-21-8-21-20z" fill={bodyFill} />
          <path d="M72 38h9c13 0 19 8 19 19s-7 19-20 19h-8" fill="none" stroke={c.base} strokeWidth="10" strokeLinecap="round" {...common} />
          <ellipse cx="45" cy="28" rx="27" ry="7" fill={c.dark} opacity=".55" />
          <ellipse cx="45" cy="27" rx="22" ry="4.5" fill="#5A3629" opacity=".65" />
          <path d="M26 44c2 17 2 29 17 39" fill="none" stroke={c.light} strokeWidth="5" strokeLinecap="round" opacity=".55" {...common} />
        </>
      )}
      {type === 'perfume' && (
        <>
          <rect x="38" y="7" width="24" height="14" rx="4" fill={c.dark} />
          <rect x="44" y="2" width="12" height="8" rx="2" fill={c.light} />
          <path d="M27 24h46c8 0 13 6 13 14v42c0 11-7 17-18 17H32c-11 0-18-6-18-17V38c0-8 5-14 13-14z" fill={bodyFill} />
          <rect x="25" y="50" width="50" height="22" rx="7" fill="#F9E5E8" opacity=".5" />
          <path d="M27 32c15-4 30-4 43 0" stroke="#fff" strokeWidth="4" opacity=".35" strokeLinecap="round" {...common} />
        </>
      )}
      {type === 'comb' && (
        <g transform="rotate(-8 50 50)">
          <rect x="5" y="25" width="90" height="19" rx="9" fill={bodyFill} />
          {Array.from({ length: 15 }, (_, i) => (
            <rect key={i} x={9 + i * 5.7} y="40" width="3.5" height={i % 2 ? 43 : 49} rx="1.7" fill={bodyFill} />
          ))}
          <path d="M14 31h67" stroke={c.light} strokeWidth="4" strokeLinecap="round" opacity=".55" {...common} />
        </g>
      )}
      {type === 'book' && (
        <g transform="rotate(3 50 50)">
          <path d="M19 8h58c7 0 10 4 10 11v67c0 5-4 8-9 8H19c-4 0-7-3-7-7V15c0-4 3-7 7-7z" fill={bodyFill} />
          <path d="M22 8h10v86H22c-6 0-10-3-10-8V16c0-5 4-8 10-8z" fill={c.dark} opacity=".5" />
          <path d="M43 31h29M43 43h24M43 55h29" stroke={c.light} strokeWidth="4" strokeLinecap="round" {...common} />
          <path d="M76 13v75" stroke="#fff" strokeWidth="2" opacity=".28" {...common} />
        </g>
      )}
      {type === 'plant' && (
        <>
          <path d="M50 48C17 43 16 17 28 8c14 5 23 17 22 40z" fill={c.light} />
          <path d="M50 48C83 42 87 18 75 7 60 14 51 27 50 48z" fill={bodyFill} />
          <path d="M50 48C37 28 37 14 50 2c13 14 13 29 0 46z" fill="#7DA26C" />
          <path d="M50 19v34" stroke={c.dark} strokeWidth="3" opacity=".65" {...common} />
          <path d="M20 52h60l-7 36c-1 6-6 9-12 9H39c-6 0-11-3-12-9z" fill="#B97848" />
          <path d="M24 61h52" stroke="#E7B78F" strokeWidth="4" opacity=".55" {...common} />
        </>
      )}
      {type === 'remote' && (
        <g transform="rotate(8 50 50)">
          <rect x="28" y="4" width="44" height="92" rx="17" fill={bodyFill} />
          <circle cx="50" cy="21" r="7" fill="#D24E59" />
          <circle cx="39" cy="38" r="5" fill={c.light} /><circle cx="61" cy="38" r="5" fill={c.light} />
          <rect x="37" y="50" width="26" height="15" rx="7" fill={c.dark} opacity=".65" />
          <circle cx="50" cy="76" r="9" fill="none" stroke={c.light} strokeWidth="4" {...common} />
          <path d="M35 11c6-4 16-4 24-1" stroke="#fff" strokeWidth="3" opacity=".2" strokeLinecap="round" {...common} />
        </g>
      )}
      {type === 'lipstick' && (
        <g transform="rotate(-5 50 50)">
          <rect x="34" y="48" width="32" height="49" rx="6" fill={c.dark} />
          <rect x="36" y="38" width="28" height="17" rx="3" fill={c.light} />
          <path d="M38 38c0-17 4-31 13-35 10 4 13 18 13 35z" fill={bodyFill} />
          <path d="M40 14c7-6 15-7 21-5" stroke="#F5B0BE" strokeWidth="4" strokeLinecap="round" opacity=".7" {...common} />
        </g>
      )}
      {type === 'accessory' && (
        <>
          <path d="M22 56c0-21 12-38 28-38s28 17 28 38-12 38-28 38-28-17-28-38z" fill="none" stroke={c.base} strokeWidth="8" {...common} />
          <path d="M50 9 62 28 50 38 38 28z" fill={c.light} stroke={c.dark} strokeWidth="3" {...common} />
          <circle cx="50" cy="57" r="11" fill={c.light} opacity=".85" />
          <circle cx="50" cy="57" r="5" fill="#FFF5C8" opacity=".9" />
        </>
      )}
      </g>
      <path d="M18 18C35 8 63 8 80 20" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".13" />
    </svg>
  );
}
