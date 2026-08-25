import { Clock3, Eye, Magnet, ShieldPlus, Sparkles } from 'lucide-react';
import { DRAWER_POWER_META } from '@/game/drawerPowerUps';
import type { DrawerPowerId } from '@/types/game';

interface Props {
  power: DrawerPowerId;
}

const ICONS = {
  time: Clock3,
  xray: Eye,
  magnet: Magnet,
  space: ShieldPlus,
} as const;

export default function PowerUpToast({ power }: Props) {
  const meta = DRAWER_POWER_META[power];
  const Icon = ICONS[power];

  return (
    <div className={`drawer-power-toast drawer-power-toast--${power}`} role="status" aria-live="polite">
      <span className="drawer-power-toast__icon" style={{ color: meta.color }}>
        <Icon size={24} strokeWidth={2.5} />
        <Sparkles className="drawer-power-toast__sparkle" size={11} />
      </span>
      <span className="drawer-power-toast__copy">
        <small>서랍 속 깜짝 스킬!</small>
        <strong>{meta.nameKo} <b>{meta.shortKo}</b></strong>
        <em>{meta.descriptionKo}</em>
      </span>
    </div>
  );
}
