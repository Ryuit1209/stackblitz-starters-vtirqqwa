import { memo, type CSSProperties } from 'react';
import { Sparkles } from 'lucide-react';
import type { DrawerRuntimeItem } from '@/types/game';
import { ITEM_TYPES } from '@/data/itemTypes';
import RealisticItemImage from '@/components/RealisticItemImage';

interface Props {
  item: DrawerRuntimeItem;
  selectable: boolean;
  hint: boolean;
  shake: boolean;
  blockerHighlight: boolean;
  cellSize: number;
  onClick: (item: DrawerRuntimeItem) => void;
}

function itemVisualHash(item: DrawerRuntimeItem): number {
  const source = `${item.id}:${item.type}:${item.pile}:${item.layer}`;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function itemSizeVariation(item: DrawerRuntimeItem): number {
  // Visual-only, deterministic variation. Replaying a level keeps the same sizes.
  return [0.94, 0.98, 1.02, 1.06, 1.1, 1.14][itemVisualHash(item) % 6];
}

type ItemPhotoStyle = CSSProperties & Record<`--${string}`, string | number>;

function DrawerItemBase({ item, selectable, hint, shake, blockerHighlight, cellSize, onClick }: Props) {
  const meta = ITEM_TYPES[item.type];
  const hitW = item.w * cellSize;
  const hitH = item.h * cellSize;
  const individualScale = itemSizeVariation(item);
  const visualScale = meta.scale * individualScale * (selectable ? 1 : 0.98);
  // v8.1: objects are about 19% larger overall while their logical hit/overlap boxes stay unchanged.
  const baseVisual = cellSize * 0.98 * visualScale;
  const visualWidth = meta.aspect >= 1
    ? baseVisual
    : baseVisual * meta.aspect;
  const visualHeight = meta.aspect >= 1
    ? baseVisual / meta.aspect
    : baseVisual;

  return (
    <button
      type="button"
      className={`drawer-object ${selectable ? 'drawer-object--selectable' : 'drawer-object--blocked'} ${hint ? 'drawer-object--hint' : ''} ${shake ? 'drawer-object--shake' : ''} ${blockerHighlight ? 'drawer-object--blocker' : ''}`}
      onClick={() => onClick(item)}
      aria-label={`${meta.nameKo}${item.powerUp ? ', 깜짝 스킬 포함' : ''}`}
      aria-disabled={!selectable}
      style={{
        left: (item.x + (item.visualOffsetX ?? 0)) * cellSize,
        top: (item.y + (item.visualOffsetY ?? 0)) * cellSize,
        width: hitW,
        height: hitH,
        zIndex: 20 + item.layer,
      }}
    >
      <span
        className="drawer-object__visual"
        style={{
          width: visualWidth,
          height: visualHeight,
          '--item-roll': `${item.rotation}deg`,
          '--item-layer-lift': `${selectable ? -2 - item.layer * 0.45 : 0}px`,
        } as ItemPhotoStyle}
      >
        <RealisticItemImage type={item.type} view="drawer" className="drawer-object__photo" aria-hidden="true" />
      </span>
      {item.powerUp && (
        <span className="drawer-power-mark" aria-hidden="true">
          <Sparkles size={12} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

export const DrawerItem = memo(DrawerItemBase);
