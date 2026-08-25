import { memo } from 'react';
import type { TrayItem } from '@/types/game';
import RealisticItemImage from '@/components/RealisticItemImage';

interface Props {
  tray: TrayItem[];
  capacity: number;
}

function StorageTrayBase({ tray, capacity }: Props) {
  const emptyCount = Math.max(0, capacity - tray.length);
  const danger = emptyCount <= 1;

  return (
    <div className={`storage-tray ${danger ? 'storage-tray--danger' : ''}`} aria-label={`보관함 ${tray.length}/${capacity}`}>
      <div className="storage-tray__label">보관함 {tray.length}/{capacity}</div>
      <div className="storage-tray__rail" style={{ gridTemplateColumns: `repeat(${capacity}, minmax(0, 1fr))` }}>
        {Array.from({ length: capacity }, (_, index) => {
          const item = tray[index];
          return (
            <div key={item?.uid ?? `empty-${index}`} className={`storage-slot ${item ? 'storage-slot--filled' : ''} ${item?.matching ? 'storage-slot--matching' : ''}`}>
              {item && <RealisticItemImage type={item.type} view="tray" className="storage-slot__icon" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const StorageTray = memo(StorageTrayBase);
