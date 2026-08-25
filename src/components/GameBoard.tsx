import { useMemo } from 'react';
import type { DrawerOrganizerId, DrawerRuntimeItem, DrawerShapeId, DrawerThemeId } from '@/types/game';
import { DrawerItem } from '@/components/DrawerItem';

interface Props {
  items: DrawerRuntimeItem[];
  selectableIds: Set<string>;
  hintItemId: string | null;
  shakeItemId: string | null;
  blockerHighlightId: string | null;
  gridCols: number;
  gridRows: number;
  drawerShape?: DrawerShapeId;
  drawerTheme?: DrawerThemeId;
  organizer?: DrawerOrganizerId;
  drawerScale?: number;
  drawerCount?: number;
  activeDrawerIndex?: number;
  remainingByDrawer?: number[];
  xrayActive?: boolean;
  onSwitchDrawer?: (index: number) => void;
  onPick: (item: DrawerRuntimeItem) => void;
}

function drawerLabel(index: number, count: number) {
  if (count === 2) return index === 0 ? '위 서랍' : '아래 서랍';
  if (count === 3) return ['위 서랍', '가운데 서랍', '아래 서랍'][index] ?? `${index + 1}번 서랍`;
  return `${index + 1}번 서랍`;
}

export default function GameBoard({
  items,
  selectableIds,
  hintItemId,
  shakeItemId,
  blockerHighlightId,
  gridCols,
  gridRows,
  drawerShape = 'classic',
  drawerTheme = 'walnut',
  organizer = 'none',
  drawerScale = 1,
  drawerCount = 1,
  activeDrawerIndex = 0,
  remainingByDrawer = [],
  xrayActive = false,
  onSwitchDrawer,
  onPick,
}: Props) {
  const cellSize = useMemo(() => {
    const viewportW = typeof window === 'undefined' ? 390 : Math.min(window.innerWidth, 540);
    const viewportH = typeof window === 'undefined' ? 760 : window.innerHeight;
    const byWidth = (viewportW - 72) / gridCols;
    const byHeight = Math.max(48, Math.min(80, (viewportH * 0.43) / gridRows));
    return Math.max(46, Math.min(76, byWidth, byHeight) * drawerScale);
  }, [gridCols, gridRows, drawerScale]);

  const boardWidth = gridCols * cellSize;
  const boardHeight = gridRows * cellSize;
  const sorted = useMemo(() => [...items].sort((a, b) => a.layer - b.layer), [items]);

  return (
    <div className="drawer-stage-wrap">
      {drawerCount > 1 && (
        <div className={`drawer-switcher drawer-switcher--${drawerCount}`} aria-label="서랍 선택">
          {Array.from({ length: drawerCount }, (_, index) => {
            const active = index === activeDrawerIndex;
            const remaining = remainingByDrawer[index] ?? 0;
            return (
              <button
                type="button"
                key={index}
                className={`drawer-switcher__drawer ${active ? 'drawer-switcher__drawer--open' : ''}`}
                onClick={() => onSwitchDrawer?.(index)}
                aria-pressed={active}
                aria-label={`${drawerLabel(index, drawerCount)}, 물건 ${remaining}개 남음`}
                disabled={active}
              >
                <span className="drawer-switcher__handle" />
                <strong>{drawerLabel(index, drawerCount)}</strong>
                <small>{remaining}개</small>
              </button>
            );
          })}
        </div>
      )}

      <div
        className={`open-drawer-shell open-drawer-shell--${drawerShape} open-drawer-theme--${drawerTheme}`}
        style={{ width: boardWidth + 32 }}
        data-organizer={organizer}
        data-drawer-index={activeDrawerIndex}
        data-renderer="photo"
      >
        <div className="open-drawer-lip open-drawer-lip--back" />
        <div
          key={activeDrawerIndex}
          className={`open-drawer-interior open-drawer-interior--switching ${xrayActive ? 'open-drawer-interior--xray' : ''}`}
          style={{ width: boardWidth, height: boardHeight }}
          role="group"
          aria-label={`${drawerLabel(activeDrawerIndex, drawerCount)} 열림`}
        >
          <div className="drawer-fabric" />
          {organizer !== 'none' && <div className={`drawer-organizer drawer-organizer--${organizer}`} aria-hidden="true" />}
          {sorted.map((item) => (
            <DrawerItem
              key={item.id}
              item={item}
              selectable={selectableIds.has(item.id)}
              hint={hintItemId === item.id}
              shake={shakeItemId === item.id}
              blockerHighlight={blockerHighlightId === item.id}
              cellSize={cellSize}
              onClick={onPick}
            />
          ))}
          {sorted.length === 0 && (
            <div className="drawer-empty-state" aria-live="polite">이 서랍은 정리 완료!</div>
          )}
        </div>
        <div className="open-drawer-lip open-drawer-lip--front">
          <span className="open-drawer-handle" />
        </div>
      </div>
    </div>
  );
}
