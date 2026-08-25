import type { ImgHTMLAttributes } from 'react';
import type { ItemTypeId } from '@/types/game';

export type RealisticItemView = 'drawer' | 'tray';

const ITEM_FILENAMES: Record<ItemTypeId, string> = {
  sock: 'sock.png',
  key: 'key.png',
  glasses: 'glasses.png',
  wallet: 'wallet.png',
  mug: 'mug.png',
  perfume: 'perfume.png',
  comb: 'comb.png',
  book: 'book.png',
  plant: 'plant.png',
  remote: 'remote.png',
  lipstick: 'lipstick.png',
  accessory: 'accessory.png',
};

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  type: ItemTypeId;
  /** Drawer objects use a true overhead photo; tray items keep their original product-photo angle. */
  view?: RealisticItemView;
}

export default function RealisticItemImage({
  type,
  view = 'tray',
  className = '',
  alt = '',
  ...props
}: Props) {
  const src = `/items-realistic/${view}/${ITEM_FILENAMES[type]}`;

  return (
    <img
      {...props}
      src={src}
      alt={alt}
      className={`realistic-item-image realistic-item-image--${view} ${className}`.trim()}
      decoding="async"
      draggable={false}
      data-item-view={view}
    />
  );
}
