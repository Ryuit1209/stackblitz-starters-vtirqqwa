import type { DrawerPowerId } from '@/types/game';

export interface DrawerPowerMeta {
  nameKo: string;
  shortKo: string;
  descriptionKo: string;
  color: string;
}

export const DRAWER_POWER_META: Record<DrawerPowerId, DrawerPowerMeta> = {
  time: {
    nameKo: '시간 되감기',
    shortKo: '-15초',
    descriptionKo: '플레이 시간이 15초 되돌아갔어요.',
    color: '#5d84c6',
  },
  xray: {
    nameKo: '엑스레이',
    shortKo: '6초 투시',
    descriptionKo: '위 물건이 투명해져 아래층까지 보여요.',
    color: '#4aa6b5',
  },
  magnet: {
    nameKo: '정리 자석',
    shortKo: '짝 끌어오기',
    descriptionKo: '보관함의 짝과 맞는 열린 물건을 끌어왔어요.',
    color: '#c45f69',
  },
  space: {
    nameKo: '보관함 확장',
    shortKo: '+1칸',
    descriptionKo: '이번 판 동안 보관함이 한 칸 늘어났어요.',
    color: '#5d9b6d',
  },
};

export const DRAWER_POWER_ORDER: DrawerPowerId[] = ['time', 'xray', 'magnet', 'space'];
